### 小程序 API 测试文件
### 基础配置
@baseUrl = https://bot.lunalensai.com/api
@userId = 261800716509642752

### ============================================
### 1. 获取开发环境 Token
### ============================================
### 👇 第一步：运行下面的请求获取 token
# @name getDevToken
GET {{baseUrl}}/v1/auth/dev/token?userId={{userId}}

### 👇 第二步：将上面返回的 data.accessToken 值复制到下面
### ⚠️ 注意：Token 有效期 1 小时，过期后需要重新获取
### 🔧 首次使用需要先部署代码修改（见 TESTING.md）
@token = eyJhbGciOiJIUzUxMiJ9.eyJyb2xlIjowLCJzaWQiOiI4NmM5ZGYwMS01YWYzLTQwYmEtOTczOC0xMmM4NmUzMmQ5NTEiLCJzdWIiOiIyNjE4MDA3MTY1MDk2NDI3NTIiLCJpYXQiOjE3NjY2ODA5NzgsImV4cCI6MTc2NjY4NDU3OH0.2RgeOSooZTYD5PPzTb-ecCP1FOufAJ46PyAFeyJm4HX-sKoL8ts1WI6M82QClRfwz_aHMJIno4BW4c-cK8Htlw

### ============================================
### 认证相关接口 (MiniAppAuthController)
### ============================================

### 2. 手机号快捷登录 (生产环境使用)
POST {{baseUrl}}/v1/miniapp/auth/phone-login
Content-Type: application/json

{
  "phoneCode": "wx_phone_code_from_wx_getPhoneNumber"
}

### 3. 微信小程序登录 (已废弃)
POST {{baseUrl}}/v1/miniapp/auth/login/mini
Content-Type: application/json

{
  "jsCode": "wx_js_code_from_wx_login",
  "deviceInfo": "miniapp-client-v1.0"
}

### ============================================
### 用户信息接口 (MiniAppUserController)
### ============================================

### 4. 获取当前用户个人信息 (含会员权益)
GET {{baseUrl}}/v1/miniapp/me
Authorization: Bearer {{token}}

### 5. 更新用户个人信息
POST {{baseUrl}}/v1/miniapp/me
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nickname": "小明测试",
  "avatarUrl": "https://cdn.example.com/avatar.jpg",
  "gender": 1,
  "birthday": "1995-08-15"
}

### 6. 部分更新用户信息 (只更新昵称)
POST {{baseUrl}}/v1/miniapp/me
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nickname": "新昵称"
}

### ============================================
### 设备管理接口 (MiniAppDeviceController)
### ============================================

### 7. 获取我的设备列表
GET {{baseUrl}}/v1/miniapp/devices/my
Authorization: Bearer {{token}}

### 8. 绑定设备
POST {{baseUrl}}/v1/miniapp/devices/bind
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "deviceSn": "ABC123456789",
  "isPrimary": false
}

### 9. 绑定设备为主设备
POST {{baseUrl}}/v1/miniapp/devices/bind
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "deviceSn": "XYZ987654321",
  "isPrimary": true
}

### 10. 通过 deviceSn 解绑设备
POST {{baseUrl}}/v1/miniapp/devices/unbind
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "deviceSn": "ABC123456789"
}

### 11. 通过 deviceId 解绑设备
POST {{baseUrl}}/v1/miniapp/devices/unbind
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "deviceId": 1234567890
}

### ============================================
### 角色管理接口 (MiniAppRoleController)
### ============================================

### 12. 获取所有上架的 PTS 角色列表
GET {{baseUrl}}/v1/miniapp/pts-roles
Authorization: Bearer {{token}}

### ============================================
### 公告系统接口 (MiniAppNoticeController)
### ============================================

### 13. 获取 Banner 列表
GET {{baseUrl}}/v1/miniapp/banners
Authorization: Bearer {{token}}

### 14. 获取公告列表
GET {{baseUrl}}/v1/miniapp/notices
Authorization: Bearer {{token}}

### ============================================
### 套餐管理接口 (MiniAppPackageController)
### ============================================

### 15. 获取所有套餐列表（含用户购买状态）
GET {{baseUrl}}/v1/miniapp/packages
Authorization: Bearer {{token}}

### ============================================
### 订单管理接口 (MiniAppOrderController)
### ============================================

### 16. 创建订单并发起支付
POST {{baseUrl}}/v1/miniapp/orders/create-and-pay
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "productId": 1001,
  "openId": "oXXXXXXXXXXXXXXX"
}

### 17. 查询我的订单列表
GET {{baseUrl}}/v1/miniapp/orders/my
Authorization: Bearer {{token}}

### 18. 开通自动续费（签约）
POST {{baseUrl}}/v1/miniapp/contracts/sign
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "openId": "oXXXXXXXXXXXXXXX",
  "planId": "123456789",
  "displayAccount": "user@example.com"
}

### 19. 取消自动续费（解约）
POST {{baseUrl}}/v1/miniapp/contracts/cancel
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "contractCode": "contract_1734949600_123456",
  "reason": "用户主动取消"
}

### ============================================
### 测试场景 - 完整设备绑定流程
### ============================================

### 场景1: 查看设备列表 -> 绑定设备 -> 再次查看列表
### Step 1: 查看当前设备列表
GET {{baseUrl}}/v1/miniapp/devices/my
Authorization: Bearer {{token}}

### Step 2: 绑定新设备
POST {{baseUrl}}/v1/miniapp/devices/bind
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "deviceSn": "TEST_DEVICE_001",
  "isPrimary": false
}

### Step 3: 再次查看设备列表(验证绑定成功)
GET {{baseUrl}}/v1/miniapp/devices/my
Authorization: Bearer {{token}}

### Step 4: 解绑刚才的设备
POST {{baseUrl}}/v1/miniapp/devices/unbind
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "deviceSn": "TEST_DEVICE_001"
}

### ============================================
### 测试场景 - 完整用户信息更新流程
### ============================================

### 场景2: 获取个人信息 -> 更新信息 -> 再次获取验证
### Step 1: 获取当前个人信息
GET {{baseUrl}}/v1/miniapp/me
Authorization: Bearer {{token}}

### Step 2: 更新个人信息
POST {{baseUrl}}/v1/miniapp/me
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nickname": "测试用户",
  "gender": 1
}

### Step 3: 再次获取个人信息(验证更新成功)
GET {{baseUrl}}/v1/miniapp/me
Authorization: Bearer {{token}}

### ============================================
### 测试场景 - 完整订购支付流程
### ============================================

### 场景3: 查看套餐 -> 下单支付 -> 查看订单
### Step 1: 查看所有套餐
GET {{baseUrl}}/v1/miniapp/packages
Authorization: Bearer {{token}}

### Step 2: 创建订单并获取支付参数
POST {{baseUrl}}/v1/miniapp/orders/create-and-pay
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "productId": 1001,
  "openId": "oXXXXXXXXXXXXXXX"
}

### Step 3: 查询我的订单（验证订单创建成功）
GET {{baseUrl}}/v1/miniapp/orders/my
Authorization: Bearer {{token}}

### ============================================
### 错误场景测试
### ============================================

### 错误1: 未登录访问接口(应返回 401)
GET {{baseUrl}}/v1/miniapp/me

### 错误2: 未登录访问套餐列表(应返回 401)
GET {{baseUrl}}/v1/miniapp/packages

### 错误3: 未登录创建订单(应返回 401)
POST {{baseUrl}}/v1/miniapp/orders/create-and-pay
Content-Type: application/json

{
  "productId": 1001,
  "openId": "oXXXXXXXXXXXXXXX"
}

### 错误4: 创建订单时缺少 openId(应返回 400)
POST {{baseUrl}}/v1/miniapp/orders/create-and-pay
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "productId": 1001
}

### 错误5: 创建订单时商品不存在(应返回 404)
POST {{baseUrl}}/v1/miniapp/orders/create-and-pay
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "productId": 999999,
  "openId": "oXXXXXXXXXXXXXXX"
}

### 错误6: 绑定不存在的设备(应返回 404)
POST {{baseUrl}}/v1/miniapp/devices/bind
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "deviceSn": "NONEXISTENT_DEVICE_999"
}

### 错误7: 解绑不存在的设备(应返回 404)
POST {{baseUrl}}/v1/miniapp/devices/unbind
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "deviceSn": "NONEXISTENT_DEVICE_999"
}

### 错误8: 解绑时未提供参数(应返回 400)
POST {{baseUrl}}/v1/miniapp/devices/unbind
Authorization: Bearer {{token}}
Content-Type: application/json

{}

### 错误9: 更新用户信息 - 昵称过长(应返回 400)
POST {{baseUrl}}/v1/miniapp/me
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nickname": "这是一个非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常长的昵称超过50个字符"
}

### 错误10: 更新用户信息 - 生日格式错误(应返回 400)
POST {{baseUrl}}/v1/miniapp/me
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "birthday": "2025-99-99"
}

### 错误11: 更新用户信息 - 生日为未来日期(应返回 400)
POST {{baseUrl}}/v1/miniapp/me
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "birthday": "2099-12-31"
}

### ============================================
### 性能测试 - 限流验证
### ============================================

### 限流测试1: 快速连续绑定设备(第6次应返回 429)
### 注意: 需要在60秒内快速执行多次
POST {{baseUrl}}/v1/miniapp/devices/bind
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "deviceSn": "RATE_LIMIT_TEST_001",
  "isPrimary": false
}

### 限流测试2: 快速连续更新个人信息(第6次应返回 429)
### 注意: 需要在60秒内快速执行多次
POST {{baseUrl}}/v1/miniapp/me
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "nickname": "限流测试"
}

### ============================================
### 反馈管理接口 (MiniAppFeedbackController)
### ============================================

### 20. 提交反馈 - 功能建议
POST {{baseUrl}}/v1/miniapp/feedback/submit
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "type": "SUGGESTION",
  "content": "希望能增加语音对话功能，这样会更方便使用",
  "contact": "13800138000"
}

### 21. 提交反馈 - 订单问题
POST {{baseUrl}}/v1/miniapp/feedback/submit
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "type": "ORDER",
  "content": "支付成功后订单状态一直显示待支付，请帮忙处理一下",
  "contact": "user@example.com"
}

### 22. 提交反馈 - 体验问题
POST {{baseUrl}}/v1/miniapp/feedback/submit
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "type": "EXPERIENCE",
  "content": "角色切换时页面加载比较慢，希望可以优化一下"
}

### 23. 提交反馈 - 账号问题
POST {{baseUrl}}/v1/miniapp/feedback/submit
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "type": "ACCOUNT",
  "content": "无法修改个人资料，保存时提示系统错误"
}

### 24. 提交反馈 - 其他
POST {{baseUrl}}/v1/miniapp/feedback/submit
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "type": "OTHER",
  "content": "希望能提供更多的设备型号选择",
  "contact": "微信号：wxid_abc123"
}

### ============================================
### 测试场景 - 反馈流程
### ============================================

### 场景4: 用户提交反馈
### Step 1: 提交功能建议
POST {{baseUrl}}/v1/miniapp/feedback/submit
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "type": "SUGGESTION",
  "content": "建议增加夜间模式，方便晚上使用",
  "contact": "13912345678"
}

### Step 2: 提交订单问题（含详细描述）
POST {{baseUrl}}/v1/miniapp/feedback/submit
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "type": "ORDER",
  "content": "订单号 ORD1734949502345789，支付完成后权益未生效，麻烦处理一下。支付时间：2025-12-25 10:30，支付金额：99元",
  "contact": "138****5678"
}

### ============================================
### 错误场景测试 - 反馈接口
### ============================================

### 错误12: 提交反馈 - 未登录(应返回 401)
POST {{baseUrl}}/v1/miniapp/feedback/submit
Content-Type: application/json

{
  "type": "SUGGESTION",
  "content": "这是一条测试反馈"
}

### 错误13: 提交反馈 - 类型为空(应返回 400)
POST {{baseUrl}}/v1/miniapp/feedback/submit
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "content": "这是一条测试反馈"
}

### 错误14: 提交反馈 - 内容为空(应返回 400)
POST {{baseUrl}}/v1/miniapp/feedback/submit
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "type": "SUGGESTION",
  "content": ""
}

### 错误15: 提交反馈 - 内容超过300字符(应返回 400)
POST {{baseUrl}}/v1/miniapp/feedback/submit
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "type": "SUGGESTION",
  "content": "这是一条非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常长的反馈内容，目的是测试300字符限制是否生效，这条内容应该会超过300个字符从而触发验证失败"
}

### 错误16: 提交反馈 - 联系方式超过50字符(应返回 400)
POST {{baseUrl}}/v1/miniapp/feedback/submit
Authorization: Bearer {{token}}
Content-Type: application/json

{
  "type": "SUGGESTION",
  "content": "这是一条测试反馈",
  "contact": "这是一个非常非常非常非常非常非常非常非常非常非常非常长的联系方式超过50个字符"
}

###
