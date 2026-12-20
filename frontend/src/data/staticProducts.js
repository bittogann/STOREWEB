// Dữ liệu dự phòng khi API chưa chạy (được sinh từ backend/utils/seedData.js)
const STATIC_PRODUCTS = [
  {
    "id": 1,
    "slug": "big-kids-logo-tee",
    "name": "BIG KIDS LOGO TEE",
    "category": "Tee",
    "price": 390000,
    "oldPrice": null,
    "colors": [
      {
        "name": "Đen",
        "hex": "#111111"
      },
      {
        "name": "Trắng",
        "hex": "#ffffff"
      },
      {
        "name": "Xám",
        "hex": "#8b7d7b"
      }
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "soldOutSizes": [],
    "badge": "New",
    "isSale": false,
    "stock": 30,
    "images": [],
    "desc": "Áo thun form boxy, in logo MIDFINGER ngực trái và đồ hoạ BIG KIDS mặt sau. Mặc đẹp với 1m70 - 65kg size M.",
    "material": "100% cotton 260gsm, co giãn 2 chiều, bề mặt mịn.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": true
  },
  {
    "id": 2,
    "slug": "midnite-graphic-tee",
    "name": "MIDNITE GRAPHIC TEE",
    "category": "Tee",
    "price": 420000,
    "oldPrice": null,
    "colors": [
      {
        "name": "Đen",
        "hex": "#111111"
      },
      {
        "name": "Navy",
        "hex": "#2f4f8f"
      }
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "soldOutSizes": [],
    "badge": null,
    "isSale": false,
    "stock": 30,
    "images": [],
    "desc": "Áo thun đồ hoạ MIDNITE, form oversized, vai rớt nhẹ.",
    "material": "100% cotton 280gsm.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": true
  },
  {
    "id": 3,
    "slug": "essential-boxy-tee",
    "name": "ESSENTIAL BOXY TEE",
    "category": "Tee",
    "price": 350000,
    "oldPrice": 450000,
    "colors": [
      {
        "name": "Trắng",
        "hex": "#ffffff"
      },
      {
        "name": "Đen",
        "hex": "#111111"
      },
      {
        "name": "Xám",
        "hex": "#8b7d7b"
      }
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "soldOutSizes": [],
    "badge": "Sale",
    "isSale": true,
    "stock": 30,
    "images": [],
    "desc": "Áo thun trơn basic, form boxy ngắn, dễ phối đồ mỗi ngày.",
    "material": "100% cotton 240gsm.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": false
  },
  {
    "id": 4,
    "slug": "embroidered-logo-hoodie",
    "name": "EMBROIDERED LOGO HOODIE",
    "category": "Hoodie",
    "price": 790000,
    "oldPrice": null,
    "colors": [
      {
        "name": "Đen",
        "hex": "#111111"
      },
      {
        "name": "Xám",
        "hex": "#8b7d7b"
      }
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "soldOutSizes": [],
    "badge": "New",
    "isSale": false,
    "stock": 30,
    "images": [],
    "desc": "Hoodie nỉ bông dày dặn, thêu logo ngực, mũ 2 lớp.",
    "material": "Nỉ bông 380gsm, 80% cotton 20% polyester.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": true
  },
  {
    "id": 5,
    "slug": "big-kids-zip-hoodie",
    "name": "BIG KIDS ZIP HOODIE",
    "category": "Hoodie",
    "price": 850000,
    "oldPrice": null,
    "colors": [
      {
        "name": "Đen",
        "hex": "#111111"
      },
      {
        "name": "Navy",
        "hex": "#2f4f8f"
      }
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "soldOutSizes": [
      "XL"
    ],
    "badge": null,
    "isSale": false,
    "stock": 30,
    "images": [],
    "desc": "Hoodie khoá kéo, form rộng, túi kangaroo hai bên.",
    "material": "Nỉ bông 380gsm.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": false
  },
  {
    "id": 6,
    "slug": "washed-crewneck-sweater",
    "name": "WASHED CREWNECK SWEATER",
    "category": "Hoodie",
    "price": 690000,
    "oldPrice": 890000,
    "colors": [
      {
        "name": "Xám",
        "hex": "#8b7d7b"
      },
      {
        "name": "Đen",
        "hex": "#111111"
      }
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "soldOutSizes": [],
    "badge": "Sale",
    "isSale": true,
    "stock": 30,
    "images": [],
    "desc": "Sweater cổ tròn wash nhẹ, hiệu ứng vintage.",
    "material": "Nỉ da cá 320gsm.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": false
  },
  {
    "id": 7,
    "slug": "coach-track-jacket",
    "name": "COACH TRACK JACKET",
    "category": "Jacket",
    "price": 990000,
    "oldPrice": null,
    "colors": [
      {
        "name": "Navy",
        "hex": "#2f4f8f"
      },
      {
        "name": "Đen",
        "hex": "#111111"
      },
      {
        "name": "Trắng",
        "hex": "#ffffff"
      }
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "soldOutSizes": [],
    "badge": "New",
    "isSale": false,
    "stock": 30,
    "images": [],
    "desc": "Áo khoác coach nhẹ, lớp lót lưới, khoá kéo YKK, thêu logo.",
    "material": "Vải dù chống nước nhẹ, lót lưới.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": true
  },
  {
    "id": 8,
    "slug": "varsity-bomber",
    "name": "VARSITY BOMBER",
    "category": "Jacket",
    "price": 1290000,
    "oldPrice": null,
    "colors": [
      {
        "name": "Đen",
        "hex": "#111111"
      },
      {
        "name": "Đỏ",
        "hex": "#c0392b"
      }
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "soldOutSizes": [],
    "badge": null,
    "isSale": false,
    "stock": 30,
    "images": [],
    "desc": "Bomber varsity phối tay da PU, thêu chữ M ngực trái.",
    "material": "Nỉ wool blend, tay PU.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": false
  },
  {
    "id": 9,
    "slug": "utility-cargo-pants",
    "name": "UTILITY CARGO PANTS",
    "category": "Pants",
    "price": 690000,
    "oldPrice": null,
    "colors": [
      {
        "name": "Đen",
        "hex": "#111111"
      },
      {
        "name": "Xám",
        "hex": "#8b7d7b"
      }
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "soldOutSizes": [],
    "badge": null,
    "isSale": false,
    "stock": 30,
    "images": [],
    "desc": "Quần cargo túi hộp, ống suông, lưng thun có dây rút.",
    "material": "Kaki 100% cotton 300gsm.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": true
  },
  {
    "id": 10,
    "slug": "wide-leg-denim",
    "name": "WIDE LEG DENIM",
    "category": "Pants",
    "price": 750000,
    "oldPrice": null,
    "colors": [
      {
        "name": "Navy",
        "hex": "#2f4f8f"
      },
      {
        "name": "Đen",
        "hex": "#111111"
      }
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "soldOutSizes": [],
    "badge": null,
    "isSale": false,
    "stock": 30,
    "images": [],
    "desc": "Quần jeans ống rộng, wash đậm, form baggy.",
    "material": "Denim 12oz.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": false
  },
  {
    "id": 11,
    "slug": "track-shorts",
    "name": "TRACK SHORTS",
    "category": "Pants",
    "price": 420000,
    "oldPrice": 520000,
    "colors": [
      {
        "name": "Đen",
        "hex": "#111111"
      },
      {
        "name": "Navy",
        "hex": "#2f4f8f"
      },
      {
        "name": "Trắng",
        "hex": "#ffffff"
      }
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "soldOutSizes": [],
    "badge": "Sale",
    "isSale": true,
    "stock": 30,
    "images": [],
    "desc": "Short thể thao nhẹ, 2 túi khoá kéo, dây rút.",
    "material": "Vải dù 2 lớp, nhanh khô.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": false
  },
  {
    "id": 12,
    "slug": "oxford-boxy-shirt",
    "name": "OXFORD BOXY SHIRT",
    "category": "Shirt",
    "price": 590000,
    "oldPrice": null,
    "colors": [
      {
        "name": "Trắng",
        "hex": "#ffffff"
      },
      {
        "name": "Navy",
        "hex": "#2f4f8f"
      }
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "soldOutSizes": [],
    "badge": null,
    "isSale": false,
    "stock": 30,
    "images": [],
    "desc": "Sơ mi oxford form boxy, cổ button-down.",
    "material": "Oxford cotton 100%.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": false
  },
  {
    "id": 13,
    "slug": "logo-dad-cap",
    "name": "LOGO DAD CAP",
    "category": "Accessories",
    "price": 290000,
    "oldPrice": null,
    "colors": [
      {
        "name": "Đen",
        "hex": "#111111"
      },
      {
        "name": "Trắng",
        "hex": "#ffffff"
      },
      {
        "name": "Đỏ",
        "hex": "#c0392b"
      }
    ],
    "sizes": [
      "Free size"
    ],
    "soldOutSizes": [],
    "badge": null,
    "isSale": false,
    "stock": 30,
    "images": [],
    "desc": "Nón lưỡi trai thêu logo, khoá điều chỉnh kim loại.",
    "material": "Cotton twill.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": true
  },
  {
    "id": 14,
    "slug": "canvas-tote-bag",
    "name": "CANVAS TOTE BAG",
    "category": "Accessories",
    "price": 250000,
    "oldPrice": null,
    "colors": [
      {
        "name": "Trắng",
        "hex": "#ffffff"
      },
      {
        "name": "Đen",
        "hex": "#111111"
      }
    ],
    "sizes": [
      "Free size"
    ],
    "soldOutSizes": [],
    "badge": null,
    "isSale": false,
    "stock": 0,
    "images": [],
    "desc": "Túi tote canvas dày, in đồ hoạ BIG KIDS.",
    "material": "Canvas 12oz.",
    "care": "Giặt máy ở nhiệt độ thường, lộn trái khi giặt. Không dùng chất tẩy. Phơi trong bóng râm.",
    "isNew": false
  }
]

export const STATIC_CATEGORIES = ["Tee","Hoodie","Jacket","Pants","Shirt","Accessories"]

export default STATIC_PRODUCTS
