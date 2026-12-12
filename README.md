# Kapibala Subtitle Adapter

把卡皮巴拉播放器的字幕搜索协议转接到光鸭云盘字幕库（gcid 哈希匹配）。

- `GET /v1/search?q=<片名/番号>` -> 光鸭 get_subtitles，番号经 data/name_gcid.json 查 gcid 精确匹配
- `GET /v1/download?id=<id>` -> 下载字幕并转 UTF-8

环境变量 `APP_ID`（可选）：设置后只接受 X-App-Id 匹配的请求。
卡皮巴拉里服务地址填本站点 URL，App ID 填与 APP_ID 相同的值（不设则留空）。
