// Lấy / tạo nội dung trang (homepage, settings) — tự tạo mặc định nếu chưa có
const SiteContent = require('../models/SiteContent')
const seed = require('./seedData')

const defaults = { homepage: seed.homepage, settings: seed.settings }

async function getContent(key) {
  let doc = await SiteContent.findOne({ key })
  if (!doc) doc = await SiteContent.create({ key, data: defaults[key]() })
  // bổ sung các khoá còn thiếu để Admin không bị lỗi khi dữ liệu cũ
  const def = defaults[key]()
  let changed = false
  for (const k of Object.keys(def)) {
    if (doc.data[k] === undefined) { doc.data[k] = def[k]; changed = true }
  }
  if (changed) { doc.markModified('data'); await doc.save() }
  return doc
}

module.exports = { getContent }
