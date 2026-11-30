// 爱回收实采 21 大品类真实问卷树 → 泛亚仓管验货口径全集（零 SVG 假图）
// 数据与实拍图全量采自 m.aihuishou.com / 爱回收公开商品库，已本地化至 public/media/aihuishou/

import { reactive } from 'vue'
import { AIHUISHOU_REAL_TREES, AIHUISHOU_DEMO_PRODUCTS } from './aihuishouRealData.js'
import { AIHUISHOU_CATALOG_100, AIHUISHOU_CATALOG_GROUPS } from './aihuishouCatalog100.js'

export const AIHUISHOU_CATEGORY_GROUPS = [
  {
    "id": "GRP-PHONE",
    "name": "手机与穿戴",
    "icon": "📱",
    "desc": "直板手机、折叠屏、智能手表、智能手环"
  },
  {
    "id": "GRP-PC",
    "name": "平板与电脑办公",
    "icon": "💻",
    "desc": "iPad平板、笔记本、Mac mini、显示器、手写笔"
  },
  {
    "id": "GRP-CAM",
    "name": "摄影摄像与航拍",
    "icon": "📷",
    "desc": "微单机身、专业镜头、无人机、Pocket 云台相机"
  },
  {
    "id": "GRP-ENT",
    "name": "游戏娱乐与声学",
    "icon": "🎮",
    "desc": "Switch/游戏机、蓝牙耳机、音箱、投影仪、电子书"
  },
  {
    "id": "GRP-DIY",
    "name": "DIY硬件与品质家电",
    "icon": "🧩",
    "desc": "电脑显卡、CPU处理器、戴森吹风机等"
  }
]

const CATEGORY_META = {
  "STD-PHONE": {
    "category": "智能手机",
    "groupId": "GRP-PHONE",
    "groupName": "手机与穿戴",
    "kind": "phone",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=161414",
      "productId": 161414,
      "primarySampledModel": "Apple iPhone 16 Pro",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "支持未拆封 5 步分支",
      "sampledModels": [
        {
          "brand": "Apple",
          "model": "iPhone 16 Pro 256G 沙漠色钛金属",
          "spec": "国行 · 支持未拆封5步防后封/二手9步全检",
          "bin": "A-11"
        },
        {
          "brand": "Apple",
          "model": "iPhone 15 Pro 256G 原色钛金属",
          "spec": "国行 · 钛金属旗舰 9步+15项功能实测",
          "bin": "A-10"
        },
        {
          "brand": "Xiaomi",
          "model": "小米 15 Pro 16G+512G",
          "spec": "国行 · 电池与屏幕纯色实测全检",
          "bin": "A-12"
        },
        {
          "brand": "Huawei",
          "model": "华为 Mate 70 Pro 12G+512G",
          "spec": "国行 · 鸿蒙系统关于本机与潜望镜检测",
          "bin": "A-12"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 1042,
      "baselineModel": "苹果 iPhone 16 Pro（9步单选+15项多选 · 含未拆封5步分支）",
      "mergedUniqueItems": "已并入「原封UV+克重防后封」、iPhone 16 相机控制侧键、ESIM占用与国行官换/展示机识别规则"
    }
  },
  "STD-FOLD": {
    "category": "折叠屏手机",
    "groupId": "GRP-PHONE",
    "groupName": "手机与穿戴",
    "kind": "fold",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=155749",
      "productId": 155749,
      "primarySampledModel": "三星 Galaxy Z Fold6 (5G版)",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "支持未拆封 & 主屏不撕膜规范",
      "sampledModels": [
        {
          "brand": "Samsung",
          "model": "Galaxy Z Fold6 12G+512G (5G版)",
          "spec": "内折叠双屏 10步全检 + 转轴专项",
          "bin": "A-13"
        },
        {
          "brand": "Huawei",
          "model": "华为 Mate X5 16G+512G 典藏版",
          "spec": "国行双屏折叠旗舰",
          "bin": "A-13"
        },
        {
          "brand": "HONOR",
          "model": "荣耀 Magic V3 12G+512G",
          "spec": "轻薄折叠屏铰链实测",
          "bin": "A-14"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 184,
      "baselineModel": "三星 Galaxy Z Fold6（10步双屏全检 + 转轴16项多选）",
      "mergedUniqueItems": "已收录主屏出厂膜「禁止撕膜」规范、副屏独立显色分级及铰链转轴开合异常项"
    }
  },
  "STD-TABLET": {
    "category": "平板电脑",
    "groupId": "GRP-PC",
    "groupName": "平板与电脑办公",
    "kind": "tablet",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=143640",
      "productId": 143640,
      "primarySampledModel": "苹果 iPad Pro (M4) 11英寸",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "第 5 步成色含全新未拆封档",
      "sampledModels": [
        {
          "brand": "Apple",
          "model": "iPad Pro 11英寸 (M4) 256G WiFi",
          "spec": "国行 · 含屏幕版本(标准/纳米纹理)与5档成色凭证",
          "bin": "A-15"
        },
        {
          "brand": "Apple",
          "model": "iPad Air 6 (M2) 11英寸 128G",
          "spec": "国行 · 平板标准5步核验",
          "bin": "A-15"
        },
        {
          "brand": "Huawei",
          "model": "华为 MatePad Pro 13.2英寸",
          "spec": "国行 · OLED柔性屏检验",
          "bin": "A-16"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 412,
      "baselineModel": "苹果 iPad Pro (M4) 11英寸（渠道/容量/蜂窝/纳米屏/成色5步）",
      "mergedUniqueItems": "已收录蜂窝网络版识别、纳米纹理玻璃版本核验与 5 级实物成色凭证留档"
    }
  },
  "STD-LAPTOP": {
    "category": "笔记本电脑",
    "groupId": "GRP-PC",
    "groupName": "平板与电脑办公",
    "kind": "laptop",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=113951",
      "productId": 113951,
      "primarySampledModel": "苹果 MacBook Pro 23年 14寸",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "第 4 步含全新机未拆封档",
      "sampledModels": [
        {
          "brand": "Apple",
          "model": "MacBook Pro 14 M3 16G+512G 银色",
          "spec": "国行 · 含内存/处理器/硬盘核对 + 6级成色凭证",
          "bin": "A-09"
        },
        {
          "brand": "Apple",
          "model": "MacBook Pro 14 M3 Max 36G/128G 1TB",
          "spec": "高配工作站配置核验",
          "bin": "A-09"
        },
        {
          "brand": "Lenovo",
          "model": "联想拯救者 Y9000P RTX4060",
          "spec": "独显游戏本满载散热与键盘检测",
          "bin": "A-09"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 520,
      "baselineModel": "苹果 MacBook Pro 23年 14寸（内存/芯片/SSD/成色4步）",
      "mergedUniqueItems": "已并入关于本机系统报告硬件验真 + 转轴D面防压痕 + 6档成色（全新~7成新以下）分级"
    }
  },
  "STD-DESKTOP": {
    "category": "台式机/迷你主机",
    "groupId": "GRP-PC",
    "groupName": "平板与电脑办公",
    "kind": "desktop",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=165677",
      "productId": 165677,
      "primarySampledModel": "苹果 Mac mini 2024年 (M4)",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "第 6 步外观含全新包装未拆封档",
      "sampledModels": [
        {
          "brand": "Apple",
          "model": "Mac mini 2024款 M4 16G+256G",
          "spec": "国行 · 8步全检+HDMI/USB/硬件锁排查",
          "bin": "D-03"
        },
        {
          "brand": "Apple",
          "model": "Mac mini M4 Pro 24G+512G",
          "spec": "高性能迷你主机",
          "bin": "A-09"
        },
        {
          "brand": "Lenovo",
          "model": "联想 ThinkCentre 迷你品牌主机",
          "spec": "i5/16G/512G 商用台式机",
          "bin": "A-09"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 145,
      "baselineModel": "苹果 Mac mini 2024年（内存/SSD/渠道/保修/处理器/外观/开机/电源线 8步）",
      "mergedUniqueItems": "已收录云账号激活锁/硬件锁、开机密码隔离逻辑与电源线齐套检查"
    }
  },
  "STD-MON": {
    "category": "显示器",
    "groupId": "GRP-PC",
    "groupName": "平板与电脑办公",
    "kind": "monitor",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=53605",
      "productId": 53605,
      "primarySampledModel": "LG 27GP850 (27英寸 NanoIPS)",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "第 6 步包装可记录原封彩盒",
      "sampledModels": [
        {
          "brand": "LG",
          "model": "LG 27GP850 27寸 2K NanoIPS 165Hz",
          "spec": "国行 · 6步+接口摇杆功能复核",
          "bin": "A-06"
        },
        {
          "brand": "AOC",
          "model": "AOC 24G10ZNE 24寸 240Hz 电竞显示器",
          "spec": "纯屏测坏点 + 原装配件袋绑定",
          "bin": "A-06"
        },
        {
          "brand": "HKC",
          "model": "HKC G25H4 24.5寸 240Hz 显示器",
          "spec": "涂层划痕/摇杆按键细查",
          "bin": "A-08"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 386,
      "baselineModel": "LG 27GP850（边框背板/底座支架/屏幕外观/屏幕显示/配件/包装 6步+多选）",
      "mergedUniqueItems": "叠加泛亚仓管 配件袋副码 专用配件袋及原盒副码强约束 + 纯色测屏拍照凭证"
    }
  },
  "STD-CAM": {
    "category": "微单/单反相机机身",
    "groupId": "GRP-CAM",
    "groupName": "摄影摄像与航拍",
    "kind": "camera",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=77087",
      "productId": 77087,
      "primarySampledModel": "索尼 ILCE-7M4 (A7M4)",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "支持全新未拆封分支",
      "sampledModels": [
        {
          "brand": "Sony",
          "model": "Alpha 7 IV (A7M4) 全画幅单机身",
          "spec": "微单 · 8步全检+CMOS白墙+快门计数",
          "bin": "D-01"
        },
        {
          "brand": "Canon",
          "model": "佳能 EOS R6 Mark II 机身",
          "spec": "微单 · 双卡槽及全像素双核对焦复测",
          "bin": "A-18"
        },
        {
          "brand": "Fujifilm",
          "model": "富士 X-T5 单机身 黑色",
          "spec": "微单 · 4000万像素CMOS与波轮拨盘检验",
          "bin": "A-18"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 215,
      "baselineModel": "索尼 ILCE-7M4 (8步单选+快门>30000/无电池/卡槽等7项多选)",
      "mergedUniqueItems": "已收录爱回收官方「开机反应判定」、CMOS表面/成像分离项、EVF取景器与无测试镜/无电池挂起流"
    }
  },
  "STD-LENS": {
    "category": "相机镜头",
    "groupId": "GRP-CAM",
    "groupName": "摄影摄像与航拍",
    "kind": "lens",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=84514",
      "productId": 84514,
      "primarySampledModel": "索尼 FE 24-70mm f/2.8 GM II",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "支持全新未拆封分支 + 碎裂无法使用分支",
      "sampledModels": [
        {
          "brand": "Sony",
          "model": "FE 24-70mm f/2.8 GM II (SEL2470GM2)",
          "spec": "大师G头 · 镜片霉斑透光/对焦马达实测",
          "bin": "A-18"
        },
        {
          "brand": "Canon",
          "model": "佳能 RF 24-70mm f/2.8L IS USM",
          "spec": "RF卡口防抖与纳米USM检测",
          "bin": "A-18"
        },
        {
          "brand": "Sigma",
          "model": "适马 24-70mm f/2.8 DG DN Art II",
          "spec": "副厂大三元通光与变焦阻尼检查",
          "bin": "A-18"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 310,
      "baselineModel": "索尼 FE 24-70mm f/2.8 GM II（使用/外壳/霉斑异物/镜片磨损/拆修/对焦 6步）",
      "mergedUniqueItems": "已收录前/后镜片手电斜射查霉斑、变焦阻尼与遮光罩/脚架环清点"
    }
  },
  "STD-DRONE": {
    "category": "无人机",
    "groupId": "GRP-CAM",
    "groupName": "摄影摄像与航拍",
    "kind": "drone",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=124550",
      "productId": 124550,
      "primarySampledModel": "大疆 DJI Mini 4 Pro",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "支持「全新机」4 步清点分支",
      "sampledModels": [
        {
          "brand": "DJI",
          "model": "DJI Mini 4 Pro (RC 2 带屏三电畅飞包)",
          "spec": "国行 · 12步全检+实名解绑+电池循环次数核验",
          "bin": "A-19"
        },
        {
          "brand": "DJI",
          "model": "DJI Air 3 三电畅飞套装",
          "spec": "双摄航拍 · 桨叶云台排线检验",
          "bin": "A-19"
        },
        {
          "brand": "DJI",
          "model": "DJI Avata 2 飞行眼镜畅飞版",
          "spec": "FPV 穿梭机 · 眼镜与穿越摇杆齐套检验",
          "bin": "A-19"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 118,
      "baselineModel": "大疆 Mini 4 Pro（12步完整验机链 + 全新机4步核验）",
      "mergedUniqueItems": "完整还原爱回收 12 步：带屏遥控版本/电数/管家/实名飞丢解绑/飞行器/云台/电池循环(0-15/16-45/>45)"
    }
  },
  "STD-ACTION": {
    "category": "运动/云台相机",
    "groupId": "GRP-CAM",
    "groupName": "摄影摄像与航拍",
    "kind": "action",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=134253",
      "productId": 134253,
      "primarySampledModel": "大疆 Osmo Pocket 3 标准版",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "支持全新未拆封分支",
      "sampledModels": [
        {
          "brand": "DJI",
          "model": "DJI Osmo Pocket 3 标准版 / 全能套装",
          "spec": "1英寸口袋云台 · 旋转屏+云台锁紧核验",
          "bin": "A-19"
        },
        {
          "brand": "DJI",
          "model": "DJI Osmo Action 5 Pro 标准版",
          "spec": "运动相机 · 前后双彩屏防水胶圈检查",
          "bin": "A-19"
        },
        {
          "brand": "Insta360",
          "model": "影石 X4 全景运动相机 8K",
          "spec": "前后鱼眼双镜头防划核验",
          "bin": "A-19"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 96,
      "baselineModel": "大疆 Osmo Pocket 3（使用/激活/云台成色/遥控/官方飞丢维修记录/屏幕/核心配件 8步）",
      "mergedUniqueItems": "已收录旋转屏幕异响排查、全能手柄/麦克风/增广镜核心配件核点及设备绑定未解除拦截"
    }
  },
  "STD-CONSOLE": {
    "category": "游戏机/掌机",
    "groupId": "GRP-ENT",
    "groupName": "游戏娱乐与声学",
    "kind": "console",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=66583",
      "productId": 66583,
      "primarySampledModel": "任天堂 Switch OLED款",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "支持全新未拆封 2 步分支",
      "sampledModels": [
        {
          "brand": "Nintendo",
          "model": "Switch OLED 白色/红蓝全套",
          "spec": "港版/日版 · 6步+11项附件(手柄/腕带/底座/读卡)复核",
          "bin": "A-20"
        },
        {
          "brand": "Sony",
          "model": "PlayStation 5 Slim 光驱版",
          "spec": "国行/港版 · DualSense 手柄与光驱读盘核验",
          "bin": "A-20"
        },
        {
          "brand": "Valve",
          "model": "Steam Deck OLED 512G 掌机",
          "spec": "便携PC掌机摇杆死区检验",
          "bin": "A-20"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 162,
      "baselineModel": "任天堂 Switch OLED款（使用/渠道/外观/屏幕外观/手柄/维修 6步+11项底座线材多选）",
      "mergedUniqueItems": "已并入一对 Joy-Con 摇杆漂移检测、底座/腕带/握把/HDMI 缺失项、卡带槽读卡功能检验"
    }
  },
  "STD-WATCH": {
    "category": "智能手表",
    "groupId": "GRP-PHONE",
    "groupName": "手机与穿戴",
    "kind": "watch",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=161405",
      "productId": 161405,
      "primarySampledModel": "Apple Watch Series 10",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "第 5 步含全新未拆封档",
      "sampledModels": [
        {
          "brand": "Apple",
          "model": "Apple Watch Series 10 46mm 铝金属 GPS",
          "spec": "国行 · 毫米级外观尺+心率GPS配对13项复测",
          "bin": "A-14"
        },
        {
          "brand": "Apple",
          "model": "Apple Watch Ultra 2 49mm 钛金属蜂窝",
          "spec": "高端户外穿戴 · 蓝宝石镜面与动作按钮核验",
          "bin": "A-14"
        },
        {
          "brand": "Huawei",
          "model": "华为 WATCH GT 5 Pro 钛空版",
          "spec": "鸿蒙穿戴 · 表圈划痕与ECG检测",
          "bin": "A-14"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 240,
      "baselineModel": "Apple Watch Series 10（渠道/尺寸/材质/连接/框壳/屏外/显色/电池 8步+13项）",
      "mergedUniqueItems": "已收录爱回收毫米级边框(>4mm/>7mm)及屏幕硬划痕(>10mm/>5×3mm)卡尺与 iCloud 解绑必查"
    }
  },
  "STD-BAND": {
    "category": "智能手环",
    "groupId": "GRP-PHONE",
    "groupName": "手机与穿戴",
    "kind": "band",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=156403",
      "productId": 156403,
      "primarySampledModel": "小米手环 9",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "第 2 步含全新未拆封使用档",
      "sampledModels": [
        {
          "brand": "Xiaomi",
          "model": "小米手环 9 标准版 / NFC版",
          "spec": "国行 · 版本+外观+磁吸线+功能4步验货",
          "bin": "B-04"
        },
        {
          "brand": "Huawei",
          "model": "华为手环 9 NFC版",
          "spec": "超轻腕带与心率功能实测",
          "bin": "B-04"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 64,
      "baselineModel": "小米手环 9（版本/外观/充电器/功能 4步）",
      "mergedUniqueItems": "校验标准/NFC/陶瓷版本差异，避免普通版充当NFC版上架"
    }
  },
  "STD-EARPHONE": {
    "category": "蓝牙耳机/耳麦",
    "groupId": "GRP-ENT",
    "groupName": "游戏娱乐与声学",
    "kind": "earphone",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=99584",
      "productId": 99584,
      "primarySampledModel": "苹果 AirPods Pro 2 (第二代)",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "支持未拆封 4 步分支（渠道+接口+A码型号）",
      "sampledModels": [
        {
          "brand": "Apple",
          "model": "AirPods Pro 2 (USB-C 版 A3047/3048/3049)",
          "spec": "国行 · 6步+降噪/入耳7项及左右耳防串码校验",
          "bin": "B-05"
        },
        {
          "brand": "Sony",
          "model": "索尼 WH-1000XM5 头戴式降噪耳机",
          "spec": "国行 · 头梁海绵压痕+ANC降噪实测",
          "bin": "B-05"
        },
        {
          "brand": "Bose",
          "model": "Bose QuietComfort Ultra 消噪耳塞",
          "spec": "充放电触点与App配对检验",
          "bin": "B-05"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 340,
      "baselineModel": "苹果 AirPods Pro 2（使用/渠道/USB-C口/A码型号/外观/双耳配对 6步+7项）",
      "mergedUniqueItems": "重点防范 USB-C(A3047) 与 Lightning(A2931) 混仓，及单只耳机失联/后配三码不合一"
    }
  },
  "STD-AUDIO": {
    "category": "蓝牙/智能音箱",
    "groupId": "GRP-ENT",
    "groupName": "游戏娱乐与声学",
    "kind": "audio",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=115005",
      "productId": 115005,
      "primarySampledModel": "马歇尔 Marshall STANMORE III",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "第 1 步外观含全新包装未拆封",
      "sampledModels": [
        {
          "brand": "Marshall",
          "model": "Stanmore III 家用蓝牙音响 黑色",
          "spec": "国行 · Marshall App正品核验+声学扫频",
          "bin": "B-02"
        },
        {
          "brand": "Apple",
          "model": "HomePod (第二代) 午夜色",
          "spec": "WiFi与顶部触控LED波纹核验",
          "bin": "B-02"
        },
        {
          "brand": "Harman Kardon",
          "model": "哈曼卡顿 Aura Studio 4 琉璃4代",
          "spec": "透明亚克力罩防划痕+氛围灯",
          "bin": "B-02"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 168,
      "baselineModel": "马歇尔 STANMORE III（外观成色/音箱电源线 2步+6项声学配对多选）",
      "mergedUniqueItems": "针对高值马歇尔增加 Marshall 官方 App 真伪连接确认与 80% 音量低音破音实测凭证"
    }
  },
  "STD-GPU": {
    "category": "电脑显卡",
    "groupId": "GRP-DIY",
    "groupName": "DIY硬件与品质家电",
    "kind": "gpu",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=128737",
      "productId": 128737,
      "primarySampledModel": "七彩虹 iGame RTX 4070 Ultra W OC",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "第 1 步校验原包装与易碎贴",
      "sampledModels": [
        {
          "brand": "Colorful",
          "model": "七彩虹 iGame RTX 4070 Ultra W OC 12G",
          "spec": "三风扇 · 原盒SN合一+FurMark温控10分钟实测",
          "bin": "D-04"
        },
        {
          "brand": "ASUS",
          "model": "华硕 TUF RTX 4080 SUPER O16G",
          "spec": "PCIe金手指+易碎贴+啸叫检测",
          "bin": "D-04"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 92,
      "baselineModel": "七彩虹 iGame RTX 4070（包装情况/外观成色/运行情况 3步）",
      "mergedUniqueItems": "结合仓管验货补充「PCIe金手指+易碎贴防拆」和「测试台FurMark烤机温控」实拍"
    }
  },
  "STD-CPU": {
    "category": "CPU 处理器",
    "groupId": "GRP-DIY",
    "groupName": "DIY硬件与品质家电",
    "kind": "cpu",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=167095",
      "productId": 167095,
      "primarySampledModel": "Intel Core i7-14700K",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "常规拆机散片/盒装实测点亮",
      "sampledModels": [
        {
          "brand": "Intel",
          "model": "Intel Core i7-14700K (散片/盒装)",
          "spec": "顶盖激光码核验 + R23 烤机点亮稳定",
          "bin": "D-04"
        },
        {
          "brand": "AMD",
          "model": "AMD Ryzen 7 9800X3D",
          "spec": "AM5 触点与电容胶封检查",
          "bin": "D-04"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 48,
      "baselineModel": "Intel Core i7 14700K（运行状态 + 外观损伤防呆）",
      "mergedUniqueItems": "重点要求上传「顶盖激光字体+底部触点防烧焦+测试主机CPU-Z点亮截图」三合一防掉包凭证"
    }
  },
  "STD-PROJECTOR": {
    "category": "智能投影仪",
    "groupId": "GRP-ENT",
    "groupName": "游戏娱乐与声学",
    "kind": "projector",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=124180",
      "productId": 124180,
      "primarySampledModel": "极米 XGIMI Z7X",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "开机/外观/镜头光斑/遥控电源 4 步核验",
      "sampledModels": [
        {
          "brand": "XGIMI",
          "model": "极米 Z7X 高亮轻薄投影仪",
          "spec": "国行 · 投白墙DMD坏点与镜头划痕专项",
          "bin": "B-03"
        },
        {
          "brand": "JMGO",
          "model": "坚果 N1S Pro 4K 三色激光云台投影",
          "spec": "三色激光色斑、云台阻尼与对焦TOF检测",
          "bin": "B-03"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 72,
      "baselineModel": "极米 Z7X（开机/外观/灯泡镜头/配件 4步+投影画面/网络2项多选）",
      "mergedUniqueItems": "新增投射白墙核查 DMD 芯片黑白坏点（星空点）实拍图规范"
    }
  },
  "STD-STYLUS": {
    "category": "智能手写笔",
    "groupId": "GRP-PC",
    "groupName": "平板与电脑办公",
    "kind": "stylus",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=28163",
      "productId": 28163,
      "primarySampledModel": "Apple Pencil（第二代 / Pro）",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "第 2 步含全新包装未拆封档",
      "sampledModels": [
        {
          "brand": "Apple",
          "model": "Apple Pencil (第二代) 磁吸充电",
          "spec": "防刻字裂尖校验 + 压感倾斜断触实画",
          "bin": "B-06"
        },
        {
          "brand": "Apple",
          "model": "Apple Pencil Pro (捏一捏悬停)",
          "spec": "适配 M4 iPad · 侧捏挤与陀螺仪旋转核验",
          "bin": "B-06"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 38,
      "baselineModel": "Apple Pencil 第二代（保修时长/外观含刻字/手写压感4项多选）",
      "mergedUniqueItems": "重点核查私刻字(影响二次转卖)、磁吸边发黑烧印及拧下笔尖检查金属针头是否弯曲"
    }
  },
  "STD-DYSON": {
    "category": "吹风机/个护电器",
    "groupId": "GRP-DIY",
    "groupName": "DIY硬件与品质家电",
    "kind": "dryer",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=116656",
      "productId": 116656,
      "primarySampledModel": "戴森 Dyson HD15 吹风机",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "支持全新未拆封 2 步分支",
      "sampledModels": [
        {
          "brand": "Dyson",
          "model": "戴森 Supersonic HD15 吹风机（4风嘴版）",
          "spec": "国行 · 通电三档温风+插头防伪铭牌+风嘴齐套",
          "bin": "B-07"
        },
        {
          "brand": "Dyson",
          "model": "戴森 Airwrap HS05 多功能美发棒",
          "spec": "温控恒温与配件磁吸锁定检验",
          "bin": "B-07"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 85,
      "baselineModel": "戴森 HD15 吹风机（使用/渠道/机身外观/维修/配件 5步）",
      "mergedUniqueItems": "已结合个护电器规范要求核查「线签SN + 插头三包铭牌」与磁吸防飞翘风嘴齐套照"
    }
  },
  "STD-EREADER": {
    "category": "电子书阅读器",
    "groupId": "GRP-ENT",
    "groupName": "游戏娱乐与声学",
    "kind": "ereader",
    "crawledMeta": {
      "sourceUrl": "https://m.aihuishou.com/n/#/inquiry?productId=32669",
      "productId": 32669,
      "primarySampledModel": "Kindle Oasis 3 (7英寸金属防水)",
      "collectedAt": "2026-11-24",
      "sealedBranchSummary": "墨水屏前光均匀度、黑点老化与亚马逊账号退出核查",
      "sampledModels": [
        {
          "brand": "Amazon",
          "model": "Kindle Oasis 3 32G 银灰/香槟金",
          "spec": "墨水屏 · 翻页实体键+冷暖阅读灯均匀度检测",
          "bin": "B-08"
        },
        {
          "brand": "BOOX",
          "model": "文石 BOOX Leaf 3 7英寸电子书",
          "spec": "开放安卓系统电纸书",
          "bin": "B-08"
        }
      ]
    },
    "baselineStats": {
      "crawledModels": 42,
      "baselineModel": "Kindle Oasis 3（内存/边框背板/屏幕外观/屏幕显示 4步+7项阅读灯/账号多选）",
      "mergedUniqueItems": "针对 E-Ink 墨水屏补充「全屏刷黑再刷白检验漏光点、局部极小黑死点与账号注销」规范"
    }
  }
}

function enrichTree(realTree, stdIdOverride = '') {
  const sid = stdIdOverride || realTree.stdId || 'STD-PHONE'
  const meta = CATEGORY_META[sid] || {}
  const baseCrawled = meta.crawledMeta || {}
  const sampledModels = (baseCrawled.sampledModels || []).map(m => ({
    ...m,
    productImage: m.productImage || realTree.productImage || ''
  }))
  return {
    ...realTree,
    stdId: sid,
    category: meta.category || realTree.category || '数码设备',
    groupId: meta.groupId || 'GRP-PHONE',
    groupName: meta.groupName || realTree.groupName || '手机与穿戴',
    kind: meta.kind || 'phone',
    version: 'v3.4-AHS实采全量',
    crawledMeta: {
      ...baseCrawled,
      sourceUrl: realTree.sourceUrl || baseCrawled.sourceUrl,
      productId: realTree.productId || baseCrawled.productId,
      primarySampledModel: realTree.productName || baseCrawled.primarySampledModel,
      collectedAt: realTree.collectedAt || '2026-11-27',
      sampledModels
    },
    baselineStats: meta.baselineStats || {
      crawledModels: 1,
      baselineModel: `${realTree.productName}（实采 ${1 + (realTree.usedSteps?.length || 0)} 单选+${realTree.multiFaults?.length || 0} 多选）`,
      mergedUniqueItems: '已还原爱回收完整步入式询问步骤与真实图例，隐藏回收报价并绑定必传实拍凭证'
    }
  }
}

export const AIHUISHOU_TREES = Object.fromEntries(
  Object.entries(AIHUISHOU_REAL_TREES).map(([sid, tree]) => [sid, enrichTree(tree, sid)])
)

const ENRICHED_DEMO_BY_PID = Object.fromEntries(
  Object.entries(AIHUISHOU_DEMO_PRODUCTS).map(([pid, tree]) => [String(pid), enrichTree(tree, tree.stdId)])
)

export { AIHUISHOU_DEMO_PRODUCTS, AIHUISHOU_CATALOG_100, AIHUISHOU_CATALOG_GROUPS }

export const DYNAMIC_PRODUCT_TREES = reactive({})
const INFLIGHT_LOADS = new Map()

export async function loadProductTree(productId) {
  const pid = String(productId || '').trim()
  if (!pid || pid === '0') return null
  if (ENRICHED_DEMO_BY_PID[pid]) return ENRICHED_DEMO_BY_PID[pid]
  if (DYNAMIC_PRODUCT_TREES[pid]) return DYNAMIC_PRODUCT_TREES[pid]
  if (INFLIGHT_LOADS.has(pid)) return INFLIGHT_LOADS.get(pid)

  const p = (async () => {
    try {
      const resp = await fetch(`./data/aihuishou/products/${pid}.json`)
      if (!resp.ok) return null
      const raw = await resp.json()
      const enriched = enrichTree(raw, raw.stdId || 'STD-PHONE')
      DYNAMIC_PRODUCT_TREES[pid] = enriched
      return enriched
    } catch (_) {
      return null
    } finally {
      INFLIGHT_LOADS.delete(pid)
    }
  })()
  INFLIGHT_LOADS.set(pid, p)
  return p
}

export function getTreeForInspection(item) {
  const pid = item?.ahsProductId ? String(item.ahsProductId) : ''
  if (pid && DYNAMIC_PRODUCT_TREES[pid]) {
    return DYNAMIC_PRODUCT_TREES[pid]
  }
  if (pid && ENRICHED_DEMO_BY_PID[pid]) {
    return ENRICHED_DEMO_BY_PID[pid]
  }
  return AIHUISHOU_TREES[item?.standardId] || AIHUISHOU_TREES['STD-PHONE']
}

// 从实采步骤中聚合所有真实的「？」查询方法与判别图例（零 SVG）
export const AIHUISHOU_GUIDES = (() => {
  const map = {}
  const allTrees = [...Object.values(AIHUISHOU_TREES), ...Object.values(ENRICHED_DEMO_BY_PID)]
  for (const tr of allTrees) {
    const steps = [tr.entryStep, ...(tr.usedSteps || []), ...(tr.sealedSteps || [])].filter(Boolean)
    for (const st of steps) {
      if (st.guide && (st.guide.rule || st.guide.images?.length || st.guide.optionGallery?.length)) {
        const key = `${tr.stdId}_${st.key}`
        map[key] = st.guide
        if (!map[st.key]) map[st.key] = st.guide
      }
    }
  }
  return map
})()
