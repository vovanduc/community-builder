# Chạy lại sau spike3 (2026-12-21, emulator 1.0.1348, cổng 9400)

`spike3-result.json` ghi `ddb.idempotent-put` = `ResourceNotFoundException`, vì script ghi ngay sau `create_table` khi bảng chưa ACTIVE (lỗi của script). Chạy lại trên cùng bảng `events` sau đó:

```text
second put: ConditionalCheckFailedException
```

MediaConvert: job cắt `00:00:01:00`–`00:00:03:00` của `in.mp4` (6 s) báo `COMPLETE`, nhưng `ffprobe` cho output:

```text
== out.mp4
stream|codec_name=h264|width=320|height=240|nb_frames=150
format|duration=6.000000
== in.mp4
stream|codec_name=h264|width=320|height=240|nb_frames=150
format|duration=6.000000
```

Rekognition `detect_labels` trên hình nền macOS `Mac Blue.heic` (khối màu trừu tượng, không có người), đổi sang JPEG 400 px: `[('Face', 66), ('Head', 66), ('Person', 66)]`.

`geo.geofence+eventbridge` trong `spike-result.json` lỗi `KeyError: 'Errors'` là lỗi của script đọc response, không phải dịch vụ từ chối.
