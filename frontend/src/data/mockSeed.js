// Dữ liệu cho chế độ demo (không cần backend). Sinh từ backend/utils/seedData.js
export default {
  "homepage": {
    "ticker": {
      "enabled": true,
      "items": [
        "MIDFINGER",
        "NEW DROP: SS25 \"BIG KIDS\"",
        "FREESHIP ĐƠN TỪ 500K",
        "STREETWEAR VIETNAM"
      ]
    },
    "hero": {
      "eyebrow": "SS25 Collection — The Big Kids",
      "title": "WE ARE\nALL\nTHE BIG\nKIDS",
      "subtitle": "Trong mỗi chúng ta luôn tồn tại một đứa trẻ tự do, tràn đầy năng lượng. MIDFINGER là nơi đánh thức và nuôi dưỡng tinh thần ấy.",
      "btnPrimary": "Shop Now",
      "btnSecondary": "Xem New Drop",
      "mediaType": "default",
      "image": null,
      "video": null
    },
    "marquee": {
      "enabled": true,
      "row1": [
        "WE ARE ALL THE BIG KIDS",
        "STREETWEAR VIETNAM"
      ],
      "row2": [
        "ART — HIP-HOP — FASHION",
        "SINCE 2020"
      ]
    },
    "banner": {
      "enabled": false,
      "eyebrow": "Lookbook",
      "title": "SS25\nLOOKBOOK",
      "desc": "Khám phá bộ sưu tập mới.",
      "btnText": "Xem ngay",
      "btnLink": "/shop",
      "mediaType": "default",
      "image": null,
      "video": null
    },
    "about": {
      "eyebrow": "Về chúng tôi",
      "title": "Born in\nSaigon.",
      "desc": "MIDFINGER ra đời năm 2020 từ tình yêu với văn hoá hip-hop, skateboarding và nghệ thuật đường phố Sài Gòn. Chúng tôi tin rằng thời trang là ngôn ngữ — và mỗi chiếc áo là một câu chuyện chưa được kể.",
      "stats": [
        {
          "num": "2020",
          "label": "Thành lập"
        },
        {
          "num": "2 Stores",
          "label": "HCMC"
        },
        {
          "num": "50+",
          "label": "Thiết kế mỗi năm"
        },
        {
          "num": "10K+",
          "label": "Khách hàng"
        }
      ]
    },
    "countdown": {
      "enabled": true,
      "eyebrow": "Coming Soon",
      "title": "SS25\n\"BIG KIDS\"\nCollection",
      "desc": "Bộ sưu tập mùa hè 2025 — lấy cảm hứng từ tinh thần tự do không giới hạn.",
      "targetDate": "2026-12-28T01:51"
    }
  },
  "settings": {
    "brandName": "MIDFINGER",
    "slogan": "We are all the big kids",
    "estYear": "2020",
    "freeShipThreshold": 500000,
    "footerDesc": "Streetwear brand sinh ra từ đường phố Sài Gòn. EST. 2020.",
    "payment": {
      "bankName": "Vietcombank",
      "bankBin": "970436",
      "accountNo": "1021630172",
      "accountName": "DANG BAO HUY"
    },
    "social": {
      "instagram": "",
      "tiktok": "",
      "facebook": ""
    },
    "seo": {
      "title": "MIDFINGER — Streetwear Vietnam",
      "description": "Local brand streetwear Việt Nam.",
      "keywords": "streetwear, local brand, midfinger"
    }
  },
  "stores": [
    {
      "id": 1,
      "name": "MIDFINGER — THỦ ĐỨC",
      "addr": "39B Nguyễn Duy Hiệu, P. Thảo Điền, Tp. Thủ Đức",
      "hours": "T2–T7: 10:00 – 21:00 · CN: 11:00 – 20:00",
      "mapUrl": ""
    },
    {
      "id": 2,
      "name": "MIDFINGER — Q.1",
      "addr": "214 Hai Bà Trưng, P. Đa Kao, Quận 1, HCMC",
      "hours": "T2–CN: 10:00 – 21:30",
      "mapUrl": ""
    }
  ],
  "discounts": [
    {
      "code": "MIDFINGER10",
      "type": "percent",
      "value": 10,
      "desc": "Giảm 10% toàn đơn"
    },
    {
      "code": "FREESHIP",
      "type": "freeship",
      "value": 0,
      "desc": "Miễn phí vận chuyển"
    },
    {
      "code": "NEWKID20",
      "type": "percent",
      "value": 20,
      "desc": "Giảm 20% cho khách mới",
      "minOrder": 500000
    }
  ],
  "categories": [
    "Tee",
    "Hoodie",
    "Jacket",
    "Pants",
    "Shirt",
    "Accessories"
  ]
}
