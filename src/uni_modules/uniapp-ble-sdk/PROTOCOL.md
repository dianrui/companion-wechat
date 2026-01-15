# BLE JSON 协议

## 消息格式

### Request（小程序 → 设备）
```json
{
  "id": "uuid",
  "type": "request",
  "cmd": "命令名",
  "data": {}
}
```

### Response（设备 → 小程序）
```json
{
  "id": "uuid",
  "type": "response",
  "cmd": "命令名",
  "code": 0,
  "msg": "ok",
  "data": {}
}
```

## 状态码

| Code | 说明 |
|------|------|
| 0 | 成功 |
| 1 | 未知错误 |
| 2 | 参数错误 |
| 3 | 命令不存在 |
| 4 | 设备忙 |
| 5 | 硬件错误 |

---

## 命令列表

### 1. device.battery.get - 获取设备电量

**Request:**
```json
{
  "id": "uuid-1",
  "type": "request",
  "cmd": "device.battery.get",
  "data": null
}
```

**Response:**
```json
{
  "id": "uuid-1",
  "type": "response",
  "cmd": "device.battery.get",
  "code": 0,
  "msg": "ok",
  "data": {
    "level": 85,
    "charging": false
  }
}
```

### 2. device.sn.get - 获取设备序列号

**Request:**
```json
{
  "id": "uuid-2",
  "type": "request",
  "cmd": "device.sn.get",
  "data": {}
}
```

**Response:**
```json
{
  "id": "uuid-2",
  "type": "response",
  "cmd": "device.sn.get",
  "code": 0,
  "msg": "ok",
  "data": {
    "sn": "PB2024120800001"
  }
}
```

### 3. device.volume.set - 设置设备音量

**Request:**
```json
{
  "id": "uuid-2",
  "type": "request",
  "cmd": "device.volume.set",
  "data": {
    "volume": 80
  }
}
```

**Response:**
```json
{
  "id": "uuid-2",
  "type": "response",
  "cmd": "device.volume.set",
  "code": 0,
  "msg": "ok",
  "data": null
}
```

### 4. device.volume.get - 获取设备音量

**Request:**
```json
{
  "id": "uuid-3",
  "type": "request",
  "cmd": "device.volume.get",
  "data": null
}
```

**Response:**
```json
{
  "id": "uuid-3",
  "type": "response",
  "cmd": "device.volume.get",
  "code": 0,
  "msg": "ok",
  "data": {
    "volume": 80
  }
}
```

### 5. tts.voice.set - 设置TTS音色

**Request:**
```json
{
  "id": "uuid-5",
  "type": "request",
  "cmd": "tts.voice.set",
  "data": {
    "voiceId": "zh_female_tianmeixiaoyuan",
    "speed": 1.0,
    "pauseDuration": 0.5,
    "age": 25.0,
    "emotion": 0.8
  }
}
```

**Response:**
```json
{
  "id": "uuid-5",
  "type": "response",
  "cmd": "tts.voice.set",
  "code": 0,
  "msg": "ok",
  "data": null
}
```

### 6. tts.voice.get - 获取TTS音色

**Request:**
```json
{
  "id": "uuid-6",
  "type": "request",
  "cmd": "tts.voice.get",
  "data": null
}
```

**Response:**
```json
{
  "id": "uuid-6",
  "type": "response",
  "cmd": "tts.voice.get",
  "code": 0,
  "msg": "ok",
  "data": {
    "voiceId": "zh_female_tianmeixiaoyuan",
    "speed": 1.0,
    "pauseDuration": 0.5,
    "age": 25.0,
    "emotion": 0.8
  }
}
```

### 7. device.health.get - 获取设备健康状态

**Request:**
```json
{
  "id": "uuid-7",
  "type": "request",
  "cmd": "device.health.get",
  "data": null
}
```

**Response:**
```json
{
  "id": "uuid-7",
  "type": "response",
  "cmd": "device.health.get",
  "code": 0,
  "msg": "ok",
  "data": {
    "sn": "PB123456782f011130375330303010062091ee9a00",
    "version": {
      "name": "1.0.0",
      "code": 1
    },
    "cpu": {
      "total": 45.5,
      "average": 38.2,
      "cores": [
        {"id": 0, "usage": 42.0},
        {"id": 1, "usage": 48.5},
        {"id": 2, "usage": 40.2},
        {"id": 3, "usage": 51.3}
      ]
    },
    "memory": 156,
    "network": {
      "status": "online",
      "latency": 28
    },
    "bluetooth": {
      "engine": "BT24",
      "name": "PanBot",
      "mac": "AA:BB:CC:DD:EE:FF",
      "status": "advertising",
      "connectedDevices": 0
    },
    "serial": {
      "connected": ["ttyUSB0"],
      "available": ["ttyS3"]
    },
    "servo": [
      {"id": 1, "angle": 90, "speed": 100},
      {"id": 2, "angle": 45, "speed": 50}
    ]
  }
}
```

### 8. network.status.get - 获取网络连接状态

**Request:**
```json
{
  "id": "uuid-8",
  "type": "request",
  "cmd": "network.status.get",
  "data": null
}
```

**Response:**
```json
{
  "id": "uuid-8",
  "type": "response",
  "cmd": "network.status.get",
  "code": 0,
  "msg": "ok",
  "data": {
    "connected": true,
    "ssid": "MyHomeWiFi",
    "ip": "192.168.1.100",
    "rssi": -45
  }
}
```

### 9. wifi.scan - 获取WiFi列表

**Request:**
```json
{
  "id": "uuid-9",
  "type": "request",
  "cmd": "wifi.scan",
  "data": null
}
```

**Response:**
```json
{
  "id": "uuid-9",
  "type": "response",
  "cmd": "wifi.scan",
  "code": 0,
  "msg": "ok",
  "data": {
    "networks": [
      {
        "ssid": "MyHomeWiFi",
        "rssi": -45,
        "encrypted": true
      },
      {
        "ssid": "Office_5G",
        "rssi": -68,
        "encrypted": true
      }
    ]
  }
}
```

### 10. wifi.connect - 连接WiFi

**Request:**
```json
{
  "id": "uuid-10",
  "type": "request",
  "cmd": "wifi.connect",
  "data": {
    "ssid": "MyHomeWiFi",
    "password": "12345678"
  }
}
```

**Response:**
```json
{
  "id": "uuid-10",
  "type": "response",
  "cmd": "wifi.connect",
  "code": 0,
  "msg": "ok",
  "data": {
    "status": "connecting"
  }
}
```
