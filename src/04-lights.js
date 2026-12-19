/* =========================================================================
 * 4. LIGHTS · 紧致锐利主光阴影 + 生物群系半球环境弹光
 * ========================================================================= */
const hemi = new THREE.HemisphereLight(0xbfd4ff, 0x3a3228, 0.7);
scene.add(hemi);
const sunLight = new THREE.DirectionalLight(0xfff0d8, 2.0);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
/* 收紧 ±28m 英雄级阴影视锥（~2.7cm/texel），配合纹素对齐消除移动锯齿抖动 */
sunLight.shadow.camera.left = -28; sunLight.shadow.camera.right = 28;
sunLight.shadow.camera.top = 28; sunLight.shadow.camera.bottom = -28;
sunLight.shadow.camera.near = 2; sunLight.shadow.camera.far = 135;
sunLight.shadow.bias = -0.00035;
sunLight.shadow.normalBias = 0.022;
sunLight.shadow.radius = 2.4;
sunLight.shadow.camera.updateProjectionMatrix();
scene.add(sunLight, sunLight.target);
