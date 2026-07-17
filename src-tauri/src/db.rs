use rusqlite::{Connection, params};
use std::path::PathBuf;
use std::sync::Mutex;

pub struct Database {
    pub conn: Mutex<Connection>,
}

impl Database {
    pub fn new(app_data_dir: PathBuf) -> Self {
        std::fs::create_dir_all(&app_data_dir).ok();
        let db_path = app_data_dir.join("zhouji-daodan.db");
        let conn = Connection::open(&db_path).expect("无法打开数据库");

        // 启用 WAL 模式
        conn.execute_batch("PRAGMA journal_mode=WAL;").ok();
        conn.execute_batch("PRAGMA foreign_keys=ON;").ok();

        // 创建表
        conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS categories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                icon TEXT NOT NULL DEFAULT '📌',
                parent_id INTEGER,
                is_default INTEGER NOT NULL DEFAULT 1,
                FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
            );

            CREATE TABLE IF NOT EXISTS expenses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                amount REAL NOT NULL,
                category_id INTEGER NOT NULL,
                date TEXT NOT NULL,
                note TEXT DEFAULT '',
                created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
                FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
            );

            CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
            CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id);
            CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);"
        ).expect("无法创建表");

        let db = Database { conn: Mutex::new(conn) };
        db.insert_default_categories();
        db
    }

    fn insert_default_categories(&self) {
        let conn = self.conn.lock().unwrap();
        let count: i64 = conn
            .query_row("SELECT COUNT(*) FROM categories", [], |row| row.get(0))
            .unwrap_or(0);

        if count > 0 {
            return;
        }

        let categories = vec![
            ("餐饮美食", "🍜", vec!["早餐", "午餐", "晚餐", "零食饮料", "外卖", "聚餐请客"]),
            ("交通出行", "🚗", vec!["公共交通", "出租车/网约车", "加油充电", "停车费", "火车/高铁", "飞机", "汽车保养"]),
            ("购物消费", "🛒", vec!["服装鞋帽", "数码电子", "日用百货", "美妆护肤", "家居用品"]),
            ("居住住房", "🏠", vec!["房租", "房贷", "水电燃气", "物业费", "维修装修"]),
            ("娱乐休闲", "🎮", vec!["电影演出", "旅游度假", "运动健身", "游戏充值", "KTV/酒吧"]),
            ("医疗健康", "💊", vec!["门诊挂号", "药品购买", "体检", "牙科", "住院"]),
            ("教育学习", "📚", vec!["培训课程", "书籍报刊", "考试报名", "文具用品"]),
            ("通讯网络", "📱", vec!["手机话费", "宽带费用", "流量套餐"]),
            ("人情往来", "🎁", vec!["红包礼金", "孝敬长辈", "慈善捐款"]),
            ("金融保险", "💰", vec!["保险费", "贷款利息", "手续费"]),
            ("其他杂项", "📦", vec!["快递", "理发", "宠物", "其他"]),
        ];

        for (name, icon, children) in &categories {
            conn.execute(
                "INSERT INTO categories (name, icon, parent_id, is_default) VALUES (?1, ?2, NULL, 1)",
                params![name, icon],
            ).unwrap();
            let parent_id = conn.last_insert_rowid();

            for child in children {
                conn.execute(
                    "INSERT INTO categories (name, icon, parent_id, is_default) VALUES (?1, '📌', ?2, 1)",
                    params![child, parent_id],
                ).unwrap();
            }
        }
    }
}

// ====== 数据模型 ======

#[derive(serde::Serialize, serde::Deserialize, Clone, Debug)]
pub struct Category {
    pub id: i64,
    pub name: String,
    pub icon: String,
    pub parent_id: Option<i64>,
    pub is_default: i64,
}

#[derive(serde::Serialize, serde::Deserialize, Clone, Debug)]
pub struct Expense {
    pub id: i64,
    pub amount: f64,
    pub category_id: i64,
    pub date: String,
    pub note: String,
    pub created_at: String,
    pub category_name: Option<String>,
    pub category_icon: Option<String>,
    pub parent_category_name: Option<String>,
    pub parent_category_icon: Option<String>,
}

#[derive(serde::Serialize, Clone, Debug)]
pub struct CategorySummary {
    pub id: i64,
    pub name: String,
    pub icon: String,
    pub total: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub parent_name: Option<String>,
}

#[derive(serde::Serialize, Clone, Debug)]
pub struct DaySummary {
    pub date: String,
    pub total: f64,
    pub count: i64,
}

#[derive(serde::Serialize, Clone, Debug)]
pub struct StatsSummary {
    pub by_parent_category: Vec<CategorySummary>,
    pub by_category: Vec<CategorySummary>,
    pub by_day: Vec<DaySummary>,
    pub total: f64,
    pub count: i64,
}
