<?php

namespace app\api\controller;

use app\common\controller\Api;
use app\common\exception\UploadException;
use app\common\library\Upload;
use think\Db;

/**
 * LOOK 美妆博主公开接口
 */
class Creator extends Api
{
    protected $noNeedLogin = ['*'];
    protected $noNeedRight = ['*'];

    const CONSENT_VERSION = 'v1';

    private static $featureKeys = [
        'faceAspectRatio',
        'jawToCheekRatio',
        'foreheadToCheekRatio',
        'lowerThirdRatio',
        'eyeSpacingRatio',
        'eyeAspectRatio',
        'noseWidthRatio',
        'lipWidthRatio',
        'lipAspectRatio',
    ];

    public function index()
    {
        $rows = Db::name('look_creator')
            ->where('status', 'normal')
            ->order('weigh desc,id desc')
            ->field('id,name,style,tip,douyin_url,tutorial_url,photo_url,feature_vector')
            ->select();

        $list = [];
        foreach ($rows as $row) {
            $vector = $row['feature_vector'];
            if (is_string($vector)) {
                $vector = json_decode($vector, true);
            }
            if (!is_array($vector)) {
                continue;
            }
            $list[] = [
                'id'            => (string)$row['id'],
                'name'          => $row['name'],
                'style'         => $row['style'],
                'tip'           => $row['tip'],
                'douyin_url'    => $row['douyin_url'],
                'tutorial_url'  => $row['tutorial_url'],
                'photo'         => $row['photo_url'],
                'featureVector' => $vector,
            ];
        }

        $this->success('ok', [
            'list'  => $list,
            'total' => count($list),
        ]);
    }

    /**
     * POST /api/creator/submit
     */
    public function submit()
    {
        if (!$this->request->isPost()) {
            $this->error('请使用 POST 提交');
        }

        $name = trim((string)$this->request->post('name', ''));
        $contactEmail = trim((string)$this->request->post('contactEmail', ''));
        $douyinUrl = trim((string)$this->request->post('douyinUrl', ''));
        $tutorialUrl = trim((string)$this->request->post('tutorialUrl', ''));
        $style = trim((string)$this->request->post('style', ''));
        $tip = trim((string)$this->request->post('tip', ''));
        $consentVersion = trim((string)$this->request->post('consentVersion', ''));

        // JSON 字段必须跳过 htmlspecialchars，否则引号会被转义导致解析失败
        $featureRaw = $this->readJsonField('featureVector');
        $qualityRaw = $this->readJsonField('qualityMetrics');

        if ($name === '' || mb_strlen($name) > 60) {
            $this->error('请填写有效的博主名称');
        }
        if (!filter_var($contactEmail, FILTER_VALIDATE_EMAIL)) {
            $this->error('请填写有效的联系邮箱');
        }
        if (!$this->isDouyinUrl($douyinUrl)) {
            $this->error('请填写有效的抖音主页链接');
        }
        if ($tutorialUrl !== '' && !$this->isDouyinUrl($tutorialUrl)) {
            $this->error('代表教程需要填写抖音链接');
        }
        if ($consentVersion !== self::CONSENT_VERSION) {
            $this->error('请确认授权声明后再提交');
        }

        $featureVector = $this->decodeJsonField($featureRaw);
        if (!$this->isValidFeatureVector($featureVector)) {
            $this->error('面部特征数据无效，请重新上传参考照');
        }

        $qualityMetrics = null;
        if ($qualityRaw !== '' && $qualityRaw !== null) {
            $qualityMetrics = $this->decodeJsonField($qualityRaw);
            if (!is_array($qualityMetrics)) {
                $this->error('质量指标数据无效');
            }
        }

        $clientIp = $this->request->ip();
        $recentCount = Db::name('look_creator_apply')
            ->where('client_ip', $clientIp)
            ->where('createtime', '>', time() - 3600)
            ->count();
        if ($recentCount >= 3) {
            $this->error('申请次数过多，请一小时后再试', null, 429);
        }

        $pendingSame = Db::name('look_creator_apply')
            ->where('contact_email', $contactEmail)
            ->where('status', 'pending')
            ->count();
        if ($pendingSame > 0) {
            $this->error('该邮箱已有待审核申请，请耐心等待');
        }

        $file = $this->request->file('referencePhoto');
        if (!$file) {
            $this->error('请上传本人正脸参考照');
        }

        try {
            $upload = new Upload($file);
            $attachment = $upload->upload();
            $photoUrl = cdnurl($attachment->url, true);
        } catch (UploadException $e) {
            $this->error($e->getMessage());
        } catch (\Exception $e) {
            $this->error('参考照上传失败，请换一张重试');
        }

        $now = time();
        Db::name('look_creator_apply')->insert([
            'name'             => $name,
            'contact_email'    => $contactEmail,
            'douyin_url'       => $douyinUrl,
            'tutorial_url'     => $tutorialUrl,
            'style'            => $style,
            'tip'              => $tip,
            'photo_url'        => $photoUrl,
            'feature_vector'   => json_encode($featureVector, JSON_UNESCAPED_UNICODE),
            'quality_metrics'  => $qualityMetrics ? json_encode($qualityMetrics, JSON_UNESCAPED_UNICODE) : '',
            'consent_version'  => self::CONSENT_VERSION,
            'client_ip'        => $clientIp,
            'status'           => 'pending',
            'createtime'       => $now,
            'updatetime'       => $now,
        ]);

        $this->success('申请已提交，审核通过后将加入公开匹配库', [
            'status' => 'pending',
        ]);
    }

    private function readJsonField($name)
    {
        if (isset($_POST[$name])) {
            return $_POST[$name];
        }
        return $this->request->post($name, '', null);
    }

    private function decodeJsonField($raw)
    {
        if (is_array($raw)) {
            return $raw;
        }
        if (!is_string($raw) || $raw === '') {
            return null;
        }
        $text = html_entity_decode($raw, ENT_QUOTES, 'UTF-8');
        $decoded = json_decode($text, true);
        if (is_array($decoded)) {
            return $decoded;
        }
        return json_decode($raw, true);
    }

    private function isDouyinUrl($value)
    {
        if (!is_string($value) || $value === '') {
            return false;
        }
        $parts = parse_url($value);
        if (!$parts || !in_array($parts['scheme'] ?? '', ['http', 'https'], true)) {
            return false;
        }
        $host = strtolower($parts['host'] ?? '');
        return $host === 'douyin.com' || substr($host, -11) === '.douyin.com';
    }

    private function isValidFeatureVector($vector)
    {
        if (!is_array($vector)) {
            return false;
        }
        foreach (self::$featureKeys as $key) {
            if (!isset($vector[$key]) || !is_numeric($vector[$key])) {
                return false;
            }
        }
        return true;
    }
}
