/* BGM：由附件 MP4 提取音频并截去最后 5 秒（共 53.235 秒），循环播放 */
const BGM_SRC = 'data:audio/mpeg;base64,{{INLINE:bgm.b64}}';
/* 贡献者头像（GitHub Contributors，按贡献排序；匿名贡献者以首字母渐变头像补齐） */
/* 终章巨幅 icon 烟花原声（素材二：0.575s 起裁剪 6.55s —— 0.01s 起升空嘶鸣，4.08s 绽放爆响） */
/* 小烟花齐放环节原声（附件视频音轨裁剪 7.65s，尾端淡出）+ 由该音轨频谱通量提取的爆点时间轴 [秒, 强度] */
const SMALL_FX_SRC = 'data:audio/mpeg;base64,{{INLINE:small-fx.b64}}';
const SMALL_FW_CUES = [[0.29,0.79],[0.464,0.83],[0.72,0.44],[1.08,0.67],[1.289,0.9],[1.463,0.65],[1.66,0.53],[1.974,0.18],[2.171,0.54],[2.368,0.65],[2.798,0.57],[2.949,0.55],[3.088,0.63],[3.39,0.72],[3.657,0.51],[3.82,0.47],[3.994,0.47],[4.214,0.47],[4.47,0.37],[4.598,0.5],[4.818,0.35],[5.097,0.42],[5.352,0.39],[5.492,0.36],[5.631,0.52],[5.828,0.6],[6.084,0.43],[6.351,0.44],[6.618,0.88],[6.803,0.21],[6.954,0.43],[7.233,0.84]];
const ICON_FX_SRC = 'data:audio/mpeg;base64,{{INLINE:icon-fx.b64}}';
const CONTRIBUTORS = {{INLINE:contributors.json}};

/* 项目 icon（沿用源文件资源） */
const ICON = 'data:image/png;base64,{{INLINE:icon.b64}}';
/* 内联资源：three.js 引擎 / 手写字体 / 离线烘焙的高分辨率细节贴图（由构建脚本写入） */
const ASSETS = /*@ASSETS_BEGIN@*/{
  asphalt: 'data:image/jpeg;base64,{{INLINE:asphalt.b64}}',
  ground: 'data:image/webp;base64,{{INLINE:ground.b64}}',
  clouds: 'data:image/webp;base64,{{INLINE:clouds.b64}}',
  lensDirt: 'data:image/webp;base64,{{INLINE:lens-dirt.b64}}',
  tread: 'data:image/webp;base64,{{INLINE:tread.b64}}',
  flakes: 'data:image/webp;base64,{{INLINE:flakes.b64}}',
  three: '{{INLINE:three.b64}}'
}/*@ASSETS_END@*/;
