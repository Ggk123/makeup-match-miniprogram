<?php

namespace app\admin\model\look;

use think\Model;

class CreatorApply extends Model
{
    protected $name = 'look_creator_apply';

    protected $autoWriteTimestamp = 'integer';

    protected $createTime = 'createtime';
    protected $updateTime = 'updatetime';
    protected $deleteTime = false;

    protected $append = [
        'status_text',
    ];

    public function getStatusList()
    {
        return [
            'pending'  => __('Pending'),
            'approved' => __('Approved'),
            'rejected' => __('Rejected'),
        ];
    }

    public function getStatusTextAttr($value, $data)
    {
        $value = $value ?: ($data['status'] ?? '');
        $list = $this->getStatusList();
        return $list[$value] ?? '';
    }
}
