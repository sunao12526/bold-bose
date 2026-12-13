'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Alert, App, AutoComplete, Button, Card, Form, Input, Space } from 'antd';
import { CloudUploadOutlined, SendOutlined } from '@ant-design/icons';
import { axiosInstance } from '@/lib/axios';
import { IotDevice, SimpleThingModel } from './types';

interface Props {
  device: IotDevice;
  thingModels: SimpleThingModel[];
  onAfterAction: () => void;
}

export const DeviceDebugForms: React.FC<Props> = ({ device, thingModels, onAfterAction }) => {
  const { message } = App.useApp();
  const [reportForm] = Form.useForm();
  const [cmdForm] = Form.useForm();
  const [reporting, setReporting] = useState(false);
  const [sending, setSending] = useState(false);
  const [lastAlerts, setLastAlerts] = useState<any[]>([]);
  const [lastReply, setLastReply] = useState<string>('');

  const attrModels = useMemo(() => thingModels.filter((m) => m.type === 1), [thingModels]);
  const serviceOptions = useMemo(
    () =>
      thingModels
        .filter((m) => m.type === 2)
        .map((m) => ({ value: m.identifier, label: `${m.name} (${m.identifier})` })),
    [thingModels],
  );

  useEffect(() => {
    reportForm.resetFields();
    reportForm.setFieldsValue({ propertiesJson: '{\n  "temperature": 26.5\n}' });
    cmdForm.resetFields();
    cmdForm.setFieldsValue({ method: '', paramsJson: '{}' });
    setLastAlerts([]);
    setLastReply('');
  }, [device.id, reportForm, cmdForm]);

  const fillTemplate = () => {
    if (attrModels.length === 0) {
      reportForm.setFieldValue('propertiesJson', JSON.stringify({ temperature: 26.5, humidity: 55 }, null, 2));
      return;
    }
    const sample: Record<string, any> = {};
    attrModels.forEach((m) => {
      if (m.dataType === 'bool') sample[m.identifier] = true;
      else if (m.dataType === 'text' || m.dataType === 'date') sample[m.identifier] = 'normal';
      else sample[m.identifier] = m.property?.min ?? 25;
    });
    reportForm.setFieldValue('propertiesJson', JSON.stringify(sample, null, 2));
  };

  const handleReport = async () => {
    try {
      const values = await reportForm.validateFields();
      let properties: Record<string, any>;
      try {
        const parsed = JSON.parse(values.propertiesJson);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          message.error('属性上报内容必须是 JSON 对象');
          return;
        }
        properties = parsed;
      } catch {
        message.error('属性 JSON 格式不合法');
        return;
      }
      setReporting(true);
      const res = await axiosInstance.post(`/iot/device/${device.id}/property/report`, { properties });
      const alerts = Array.isArray(res.data?.triggeredAlerts) ? res.data.triggeredAlerts : [];
      setLastAlerts(alerts);
      if (alerts.length > 0) {
        message.warning(`属性已上报并更新影子，触发 ${alerts.length} 条告警规则！`);
      } else {
        message.success('属性已上报，设备影子与在线状态已同步更新');
      }
      onAfterAction();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '属性上报失败');
    } finally {
      setReporting(false);
    }
  };

  const handleCommand = async () => {
    try {
      const values = await cmdForm.validateFields();
      let params: Record<string, any> = {};
      const raw = (values.paramsJson || '').trim();
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            message.error('指令参数必须是 JSON 对象');
            return;
          }
          params = parsed;
        } catch {
          message.error('指令参数 JSON 格式不合法');
          return;
        }
      }
      setSending(true);
      const res = await axiosInstance.post(`/iot/device/${device.id}/command`, {
        method: values.method.trim(),
        params,
      });
      setLastReply(JSON.stringify(res.data?.reply ?? { code: 200, message: 'dispatched' }));
      message.success('控制指令已下发');
      onAfterAction();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '指令下发失败');
    } finally {
      setSending(false);
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card
        size="small"
        title="模拟属性上报（更新设备影子并评估告警规则）"
        extra={<Button type="link" size="small" onClick={fillTemplate}>按物模型生成模板</Button>}
      >
        <Form form={reportForm} layout="vertical">
          <Form.Item name="propertiesJson" label="上报属性 (JSON 对象)" rules={[{ required: true, message: '请输入上报属性 JSON' }]}>
            <Input.TextArea rows={4} style={{ fontFamily: 'monospace' }} placeholder='{"temperature": 45, "humidity": 60}' />
          </Form.Item>
          <Button type="primary" icon={<CloudUploadOutlined />} loading={reporting} onClick={handleReport}>
            提交属性上报
          </Button>
        </Form>
        {lastAlerts.length > 0 && (
          <Alert
            style={{ marginTop: 12 }}
            type="warning"
            showIcon
            message={`本次上报触发 ${lastAlerts.length} 条告警`}
            description={lastAlerts.map((a) => `${a.configName} (${a.identifier}=${a.actualValue})`).join('；')}
          />
        )}
      </Card>

      <Card size="small" title="下发控制指令 (Service Command)">
        <Form form={cmdForm} layout="vertical">
          <Form.Item name="method" label="指令方法 (Method)" rules={[{ required: true, message: '请输入或选择指令方法' }, { max: 100, message: '最多 100 个字符' }]}>
            <AutoComplete options={serviceOptions} placeholder="输入或选择服务标识符，如 thing.service.reboot" />
          </Form.Item>
          <Form.Item name="paramsJson" label="指令参数 (JSON 对象)">
            <Input.TextArea rows={3} style={{ fontFamily: 'monospace' }} placeholder='{"switch": 1}' />
          </Form.Item>
          <Button type="primary" icon={<SendOutlined />} loading={sending} onClick={handleCommand}>
            立即下发指令
          </Button>
        </Form>
        {lastReply && (
          <Alert style={{ marginTop: 12 }} type="success" showIcon message={`下发回执：${lastReply}`} />
        )}
      </Card>
    </Space>
  );
};
