// 微信云开发数据库集合初始化指南
// 请在微信开发者工具的云开发控制台 -> 数据库 中创建以下集合

/*
集合1: users (用户信息)
权限: 仅创建者可读写
索引: 
- openid (唯一索引)

示例数据结构:
{
  "_id": "用户ID",
  "openid": "微信openid", 
  "name": "用户昵称",
  "avatarUrl": "头像URL",
  "createTime": "创建时间"
}
*/

/*
集合2: rooms (房间信息)  
权限: 仅创建者可读写
索引:
- ownerId
- inviteCode (唯一索引)

示例数据结构:
{
  "_id": "房间ID",
  "name": "房间名称",
  "ownerId": "房主openid",
  "inviteCode": "邀请码",
  "members": [
    {
      "openid": "成员openid",
      "name": "成员昵称", 
      "avatarUrl": "头像URL",
      "balance": 0,
      "role": "owner/member"
    }
  ],
  "createTime": "创建时间",
  "status": "active"
}
*/

/*
集合3: transactions (交易记录)
权限: 仅创建者可读写
索引:
- roomId
- payerOpenid
- receiverOpenid

示例数据结构:
{
  "_id": "交易ID",
  "roomId": "房间ID",
  "payerOpenid": "付款人openid",
  "receiverOpenid": "收款人openid", 
  "amount": 100,
  "description": "交易描述",
  "createTime": "创建时间"
}
*/