// 默认连接 uniCloud。H5 可用 ?mode=demo 本地预览，微信本地演示可在此设为 demo。
let mode = 'cloud'
// #ifdef H5
const selectedMode = new URLSearchParams(window.location.search).get('mode')
if (selectedMode === 'demo' || selectedMode === 'cloud') mode = selectedMode
// #endif
export const dataMode = mode

