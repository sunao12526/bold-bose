'use client';

import React from 'react';
import { Button, Col, Form, Input, InputNumber, Row, Select } from 'antd';
import type { FormInstance } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';

interface OptionItem {
  value: number | string;
  label: string;
}

interface Props {
  fieldName: number;
  index: number;
  canRemove: boolean;
  form: FormInstance;
  subjectOptions: OptionItem[];
  currencyOptions: OptionItem[];
  onRemove: () => void;
}

export const VoucherEntryRow: React.FC<Props> = ({
  fieldName,
  index,
  canRemove,
  form,
  subjectOptions,
  currencyOptions,
  onRemove,
}) => {
  const handleDebitChange = (val: number | null) => {
    if (val && val > 0) {
      form.setFieldValue(['entries', fieldName, 'creditYuan'], 0);
    }
  };

  const handleCreditChange = (val: number | null) => {
    if (val && val > 0) {
      form.setFieldValue(['entries', fieldName, 'debitYuan'], 0);
    }
  };

  return (
    <Row gutter={8} align="middle" style={{ marginBottom: 8 }}>
      <Col span={1} style={{ textAlign: 'center', color: '#8c8c8c' }}>
        {index + 1}
      </Col>
      <Col span={6}>
        <Form.Item
          name={[fieldName, 'digest']}
          style={{ marginBottom: 0 }}
          rules={[
            { required: true, message: '请输入摘要' },
            { max: 255, message: '最多 255 字' },
          ]}
        >
          <Input placeholder="摘要（如：收到销售款）" />
        </Form.Item>
      </Col>
      <Col span={6}>
        <Form.Item
          name={[fieldName, 'subjectId']}
          style={{ marginBottom: 0 }}
          rules={[{ required: true, message: '请选择科目' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="选择会计科目"
            options={subjectOptions}
          />
        </Form.Item>
      </Col>
      <Col span={3}>
        <Form.Item
          name={[fieldName, 'currency']}
          style={{ marginBottom: 0 }}
          rules={[{ required: true, message: '选币别' }]}
        >
          <Select options={currencyOptions} />
        </Form.Item>
      </Col>
      <Col span={3}>
        <Form.Item name={[fieldName, 'debitYuan']} style={{ marginBottom: 0 }}>
          <InputNumber
            min={0}
            precision={2}
            style={{ width: '100%' }}
            placeholder="借方(元)"
            onChange={handleDebitChange}
          />
        </Form.Item>
      </Col>
      <Col span={3}>
        <Form.Item name={[fieldName, 'creditYuan']} style={{ marginBottom: 0 }}>
          <InputNumber
            min={0}
            precision={2}
            style={{ width: '100%' }}
            placeholder="贷方(元)"
            onChange={handleCreditChange}
          />
        </Form.Item>
      </Col>
      <Col span={2} style={{ textAlign: 'center' }}>
        <Button
          type="text"
          danger
          size="small"
          icon={<DeleteOutlined />}
          disabled={!canRemove}
          onClick={onRemove}
        />
      </Col>
    </Row>
  );
};
