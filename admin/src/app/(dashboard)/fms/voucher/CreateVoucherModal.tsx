'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  App,
  Button,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Typography,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { axiosInstance } from '@/lib/axios';
import {
  FmsAccountSet,
  FmsCurrency,
  FmsSubject,
  FmsVoucherWord,
  formatFen,
  yuanToFen,
} from '../account/types';
import { VoucherEntryRow } from './VoucherEntryRow';

dayjs.extend(customParseFormat);

interface Props {
  open: boolean;
  accountSet?: FmsAccountSet;
  subjects: FmsSubject[];
  voucherWords: FmsVoucherWord[];
  currencies: FmsCurrency[];
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateVoucherModal: React.FC<Props> = ({
  open,
  accountSet,
  subjects,
  voucherWords,
  currencies,
  onClose,
  onSuccess,
}) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const watchedEntries = Form.useWatch('entries', form) || [];

  const defaultWord = useMemo(() => {
    return voucherWords.find((w) => w.isDefault)?.word || voucherWords[0]?.word || '记';
  }, [voucherWords]);

  const baseCurrency = accountSet?.baseCurrency || 'CNY';

  const wordOptions = useMemo(() => {
    if (voucherWords.length > 0) {
      return voucherWords.map((w) => ({ value: w.word, label: `${w.word}（${w.title}）` }));
    }
    return [
      { value: '记', label: '记（记账凭证）' },
      { value: '收', label: '收（收款凭证）' },
      { value: '付', label: '付（付款凭证）' },
      { value: '转', label: '转（转账凭证）' },
    ];
  }, [voucherWords]);

  const currencyOptions = useMemo(() => {
    const codes = new Set<string>([baseCurrency]);
    currencies.forEach((c) => codes.add(c.code));
    return Array.from(codes).map((code) => ({ value: code, label: code }));
  }, [currencies, baseCurrency]);

  const subjectOptions = useMemo(
    () => subjects.map((s) => ({ value: s.id, label: `${s.code} ${s.name}` })),
    [subjects],
  );

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    const initPeriod = accountSet?.currentPeriod
      ? dayjs(accountSet.currentPeriod, 'YYYY-MM')
      : dayjs();
    form.setFieldsValue({
      period: initPeriod.isValid() ? initPeriod : dayjs(),
      voucherWord: defaultWord,
      voucherDate: dayjs(),
      attachments: 0,
      remark: '',
      entries: [
        { digest: '', subjectId: undefined, currency: baseCurrency, debitYuan: 0, creditYuan: 0 },
        { digest: '', subjectId: undefined, currency: baseCurrency, debitYuan: 0, creditYuan: 0 },
      ],
    });
  }, [open, accountSet, defaultWord, baseCurrency, form]);

  const balanceInfo = useMemo(() => {
    let debitFen = 0;
    let creditFen = 0;
    watchedEntries.forEach((item: any) => {
      debitFen += yuanToFen(item?.debitYuan);
      creditFen += yuanToFen(item?.creditYuan);
    });
    const diffFen = debitFen - creditFen;
    return { debitFen, creditFen, diffFen, balanced: debitFen > 0 && diffFen === 0 };
  }, [watchedEntries]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (!accountSet?.id) {
        message.warning('请先选择财务账套');
        return;
      }
      const rawEntries: any[] = values.entries || [];
      if (rawEntries.length < 2) {
        message.error('记账凭证至少包含两条分录');
        return;
      }
      const entries = [];
      let totalDebit = 0;
      let totalCredit = 0;
      for (let i = 0; i < rawEntries.length; i += 1) {
        const e = rawEntries[i];
        const debit = yuanToFen(e.debitYuan);
        const credit = yuanToFen(e.creditYuan);
        if ((debit > 0 && credit > 0) || (debit === 0 && credit === 0)) {
          message.error(`第 ${i + 1} 行分录必须在借方或贷方单侧记账且金额大于 0`);
          return;
        }
        totalDebit += debit;
        totalCredit += credit;
        entries.push({
          digest: String(e.digest || '').trim(),
          subjectId: Number(e.subjectId),
          debit,
          credit,
          currency: e.currency || baseCurrency,
        });
      }
      if (totalDebit !== totalCredit || totalDebit <= 0) {
        message.error(
          `借贷不平衡：借方 ${formatFen(totalDebit)}，贷方 ${formatFen(totalCredit)}`,
        );
        return;
      }
      setSaving(true);
      await axiosInstance.post('/fms/voucher', {
        accountSetId: accountSet.id,
        period: dayjs(values.period).format('YYYY-MM'),
        voucherWord: values.voucherWord || '记',
        voucherDate: dayjs(values.voucherDate).format('YYYY-MM-DD'),
        attachments: Number(values.attachments || 0),
        entries,
        remark: values.remark?.trim() ? values.remark.trim() : null,
      });
      message.success('记账凭证录入成功');
      onClose();
      onSuccess();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.message || '录入记账凭证失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      forceRender
      title="录入记账凭证"
      open={open}
      width={960}
      confirmLoading={saving}
      onCancel={onClose}
      onOk={handleOk}
      okText="保存凭证"
    >
      <Form form={form} layout="vertical">
        <Row gutter={12}>
          <Col span={6}>
            <Form.Item name="period" label="会计期间" rules={[{ required: true, message: '请选择期间' }]}>
              <DatePicker picker="month" format="YYYY-MM" style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="voucherWord" label="凭证字" rules={[{ required: true, message: '请选择凭证字' }]}>
              <Select options={wordOptions} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="voucherDate" label="凭证日期" rules={[{ required: true, message: '请选择日期' }]}>
              <DatePicker format="YYYY-MM-DD" style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="attachments" label="附单据张数">
              <InputNumber min={0} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={8} style={{ marginBottom: 6, fontWeight: 500, color: '#595959' }}>
          <Col span={1} style={{ textAlign: 'center' }}>#</Col>
          <Col span={6}>摘要</Col>
          <Col span={6}>会计科目</Col>
          <Col span={3}>币别</Col>
          <Col span={3}>借方金额（元）</Col>
          <Col span={3}>贷方金额（元）</Col>
          <Col span={2} style={{ textAlign: 'center' }}>操作</Col>
        </Row>

        <Form.List name="entries">
          {(fields, { add, remove }) => (
            <>
              {fields.map((field, idx) => (
                <VoucherEntryRow
                  key={field.key}
                  fieldName={field.name}
                  index={idx}
                  canRemove={fields.length > 2}
                  form={form}
                  subjectOptions={subjectOptions}
                  currencyOptions={currencyOptions}
                  onRemove={() => remove(field.name)}
                />
              ))}
              <Button
                type="dashed"
                block
                icon={<PlusOutlined />}
                style={{ marginTop: 4, marginBottom: 12 }}
                onClick={() =>
                  add({ digest: '', subjectId: undefined, currency: baseCurrency, debitYuan: 0, creditYuan: 0 })
                }
              >
                新增分录行
              </Button>
            </>
          )}
        </Form.List>

        <Alert
          type={balanceInfo.balanced ? 'success' : 'warning'}
          showIcon
          style={{ marginBottom: 12 }}
          message={
            <Space size="large" wrap>
              <span>借方合计：<strong>{formatFen(balanceInfo.debitFen)}</strong></span>
              <span>贷方合计：<strong>{formatFen(balanceInfo.creditFen)}</strong></span>
              <span>差额：<strong>{formatFen(balanceInfo.diffFen)}</strong></span>
              <Typography.Text type={balanceInfo.balanced ? 'success' : 'danger'}>
                {balanceInfo.balanced ? '试算平衡，可保存' : '借贷尚未平衡或金额为 0'}
              </Typography.Text>
            </Space>
          }
        />

        <Form.Item name="remark" label="备注" rules={[{ max: 500, message: '最多 500 字' }]}>
          <Input.TextArea rows={2} maxLength={500} placeholder="可选填写凭证说明" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
