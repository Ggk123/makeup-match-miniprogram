<?php

namespace app\admin\controller\look;

use app\common\controller\Backend;
use think\Db;

/**
 * LOOK 博主入驻审核
 *
 * @icon fa fa-inbox
 */
class CreatorApply extends Backend
{
    /**
     * @var \app\admin\model\look\CreatorApply
     */
    protected $model = null;

    protected $noNeedRight = [];

    private static $featureKeys = [
        'faceAspectRatio'      => '脸部长宽比',
        'jawToCheekRatio'      => '下颌 / 颧骨宽度',
        'foreheadToCheekRatio' => '上庭 / 颧骨宽度',
        'lowerThirdRatio'      => '下庭长度占比',
        'eyeSpacingRatio'      => '眼间距占脸宽',
        'eyeAspectRatio'       => '双眼长宽比',
        'noseWidthRatio'       => '鼻翼宽度占比',
        'lipWidthRatio'        => '唇宽占比',
        'lipAspectRatio'       => '唇厚 / 唇宽',
    ];

    public function _initialize()
    {
        parent::_initialize();
        $this->model = new \app\admin\model\look\CreatorApply;
        $this->view->assign('statusList', $this->model->getStatusList());
    }

    public function add()
    {
        $this->error('入驻申请仅能通过小程序提交');
    }

    public function edit($ids = null)
    {
        $this->error('请使用审核详情页处理申请');
    }

    /**
     * 审核详情
     */
    public function detail($ids = null)
    {
        $row = $this->model->get($ids);
        if (!$row) {
            $this->error(__('No Results were found'));
        }

        $featureVector = $this->decodeJson($row['feature_vector']);
        $qualityMetrics = $this->decodeJson($row['quality_metrics']);
        $featureRows = [];
        if (is_array($featureVector)) {
            foreach (self::$featureKeys as $key => $label) {
                if (!isset($featureVector[$key])) {
                    continue;
                }
                $featureRows[] = [
                    'key'   => $key,
                    'label' => $label,
                    'value' => number_format((float)$featureVector[$key], 3, '.', ''),
                ];
            }
        }

        $this->view->assign('row', $row);
        $this->view->assign('ids', $ids);
        $this->view->assign('featureRows', $featureRows);
        $this->view->assign('qualityMetrics', $qualityMetrics ?: []);
        return $this->view->fetch();
    }

    /**
     * 审核通过：写入公开博主库
     */
    public function approve($ids = null)
    {
        if (!$this->request->isPost()) {
            $this->error(__('Invalid parameters'));
        }

        $row = $this->model->get($ids);
        if (!$row) {
            $this->error(__('No Results were found'));
        }
        if ($row['status'] !== 'pending') {
            $this->error('仅待审核申请可通过');
        }
        if (!$this->isValidFeatureVector($this->decodeJson($row['feature_vector']))) {
            $this->error('特征数据无效，无法入库');
        }

        $exists = Db::name('look_creator')
            ->where('douyin_url', $row['douyin_url'])
            ->count();
        if ($exists > 0) {
            $this->error('该抖音主页已在博主库中，请勿重复通过');
        }

        Db::startTrans();
        try {
            $now = time();
            Db::name('look_creator')->insert([
                'name'           => $row['name'],
                'style'          => $row['style'] ?: '妆容参考',
                'tip'            => $row['tip'],
                'douyin_url'     => $row['douyin_url'],
                'tutorial_url'   => $row['tutorial_url'],
                'photo_url'      => $row['photo_url'],
                'feature_vector' => $row['feature_vector'],
                'weigh'          => (int)$row['id'],
                'status'         => 'normal',
                'createtime'     => $now,
                'updatetime'     => $now,
            ]);

            $row->save([
                'status'      => 'approved',
                'review_note' => '',
                'updatetime'  => $now,
            ]);

            Db::commit();
        } catch (\Exception $e) {
            Db::rollback();
            $this->error($e->getMessage());
        }

        $this->success('已通过，并加入公开博主库');
    }

    /**
     * 审核拒绝
     */
    public function reject($ids = null)
    {
        if (!$this->request->isPost()) {
            $this->error(__('Invalid parameters'));
        }

        $row = $this->model->get($ids);
        if (!$row) {
            $this->error(__('No Results were found'));
        }
        if ($row['status'] !== 'pending') {
            $this->error('仅待审核申请可拒绝');
        }

        $reviewNote = trim((string)$this->request->post('review_note', ''));
        if ($reviewNote === '') {
            $this->error('请填写拒绝原因');
        }
        if (mb_strlen($reviewNote) > 255) {
            $this->error('拒绝原因不能超过 255 字');
        }

        $row->save([
            'status'      => 'rejected',
            'review_note' => $reviewNote,
            'updatetime'  => time(),
        ]);

        $this->success('已拒绝该申请');
    }

    private function decodeJson($raw)
    {
        if (is_array($raw)) {
            return $raw;
        }
        if (!is_string($raw) || $raw === '') {
            return null;
        }
        $decoded = json_decode(html_entity_decode($raw, ENT_QUOTES, 'UTF-8'), true);
        return is_array($decoded) ? $decoded : json_decode($raw, true);
    }

    private function isValidFeatureVector($vector)
    {
        if (!is_array($vector)) {
            return false;
        }
        foreach (array_keys(self::$featureKeys) as $key) {
            if (!isset($vector[$key]) || !is_numeric($vector[$key])) {
                return false;
            }
        }
        return true;
    }
}
