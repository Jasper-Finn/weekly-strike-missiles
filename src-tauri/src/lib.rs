mod db;

use db::*;
use rusqlite::params;
use tauri::Manager;
use std::fs;

// ========== 分类相关命令 ==========

#[tauri::command]
fn get_categories(state: tauri::State<Database>) -> Result<Vec<Category>, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, name, icon, parent_id, is_default FROM categories ORDER BY parent_id ASC, id ASC")
        .map_err(|e| e.to_string())?;

    let categories = stmt
        .query_map([], |row| {
            Ok(Category {
                id: row.get(0)?,
                name: row.get(1)?,
                icon: row.get(2)?,
                parent_id: row.get(3)?,
                is_default: row.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    Ok(categories)
}

#[tauri::command]
fn add_category(state: tauri::State<Database>, name: String, icon: String, parent_id: Option<i64>) -> Result<Category, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO categories (name, icon, parent_id, is_default) VALUES (?1, ?2, ?3, 0)",
        params![name, icon, parent_id],
    ).map_err(|e| e.to_string())?;

    let id = conn.last_insert_rowid();
    Ok(Category { id, name, icon, parent_id, is_default: 0 })
}

#[tauri::command]
fn delete_category(state: tauri::State<Database>, id: i64) -> Result<serde_json::Value, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;

    // 检查是否有子分类
    let child_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM categories WHERE parent_id = ?1", params![id], |row| row.get(0))
        .map_err(|e| e.to_string())?;
    if child_count > 0 {
        return Ok(serde_json::json!({"success": false, "message": "该分类下还有子分类，请先删除子分类"}));
    }

    // 检查是否有花销记录
    let expense_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM expenses WHERE category_id = ?1", params![id], |row| row.get(0))
        .map_err(|e| e.to_string())?;
    if expense_count > 0 {
        return Ok(serde_json::json!({"success": false, "message": "该分类下有花销记录，请先删除相关记录"}));
    }

    conn.execute("DELETE FROM categories WHERE id = ?1 AND is_default = 0", params![id])
        .map_err(|e| e.to_string())?;
    Ok(serde_json::json!({"success": true}))
}

// ========== 花销相关命令 ==========

#[tauri::command]
fn add_expense(state: tauri::State<Database>, amount: f64, category_id: i64, date: String, note: String) -> Result<Expense, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO expenses (amount, category_id, date, note, created_at) VALUES (?1, ?2, ?3, ?4, datetime('now', 'localtime'))",
        params![amount, category_id, date, note],
    ).map_err(|e| e.to_string())?;

    let id = conn.last_insert_rowid();
    Ok(Expense {
        id,
        amount,
        category_id,
        date,
        note,
        created_at: String::new(),
        category_name: None,
        category_icon: None,
        parent_category_name: None,
        parent_category_icon: None,
    })
}

#[tauri::command]
fn get_expenses(
    state: tauri::State<Database>,
    start_date: Option<String>,
    end_date: Option<String>,
    category_id: Option<i64>,
) -> Result<Vec<Expense>, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;

    let mut query = String::from(
        "SELECT e.id, e.amount, e.category_id, e.date, e.note, e.created_at,
                c.name, c.icon, pc.name, pc.icon
         FROM expenses e
         JOIN categories c ON e.category_id = c.id
         LEFT JOIN categories pc ON c.parent_id = pc.id
         WHERE 1=1"
    );

    let mut param_values: Vec<Box<dyn rusqlite::types::ToSql>> = Vec::new();

    if let Some(ref sd) = start_date {
        query.push_str(" AND e.date >= ?");
        param_values.push(Box::new(sd.clone()));
    }
    if let Some(ref ed) = end_date {
        query.push_str(" AND e.date <= ?");
        param_values.push(Box::new(ed.clone()));
    }
    if let Some(cid) = category_id {
        query.push_str(" AND e.category_id = ?");
        param_values.push(Box::new(cid));
    }

    query.push_str(" ORDER BY e.date DESC, e.created_at DESC");

    let mut stmt = conn.prepare(&query).map_err(|e| e.to_string())?;

    let param_refs: Vec<&dyn rusqlite::types::ToSql> = param_values.iter().map(|p| p.as_ref()).collect();

    let expenses = stmt
        .query_map(param_refs.as_slice(), |row| {
            Ok(Expense {
                id: row.get(0)?,
                amount: row.get(1)?,
                category_id: row.get(2)?,
                date: row.get(3)?,
                note: row.get(4)?,
                created_at: row.get(5)?,
                category_name: row.get(6)?,
                category_icon: row.get(7)?,
                parent_category_name: row.get(8)?,
                parent_category_icon: row.get(9)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    Ok(expenses)
}

#[tauri::command]
fn delete_expense(state: tauri::State<Database>, id: i64) -> Result<serde_json::Value, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM expenses WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(serde_json::json!({"success": true}))
}

// ========== 统计相关命令 ==========

#[tauri::command]
fn get_summary(state: tauri::State<Database>, start_date: String, end_date: String) -> Result<StatsSummary, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;

    let mut stmt = conn.prepare(
        "SELECT pc.id, pc.name, pc.icon, SUM(e.amount) as total
         FROM expenses e
         JOIN categories c ON e.category_id = c.id
         JOIN categories pc ON c.parent_id = pc.id
         WHERE e.date >= ?1 AND e.date <= ?2
         GROUP BY pc.id
         ORDER BY total DESC"
    ).map_err(|e| e.to_string())?;

    let by_parent_category = stmt
        .query_map(params![start_date, end_date], |row| {
            Ok(CategorySummary {
                id: row.get(0)?,
                name: row.get(1)?,
                icon: row.get(2)?,
                total: row.get(3)?,
                parent_name: None,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    let mut stmt = conn.prepare(
        "SELECT c.id, c.name, c.icon, pc.name, SUM(e.amount) as total
         FROM expenses e
         JOIN categories c ON e.category_id = c.id
         JOIN categories pc ON c.parent_id = pc.id
         WHERE e.date >= ?1 AND e.date <= ?2
         GROUP BY c.id
         ORDER BY total DESC"
    ).map_err(|e| e.to_string())?;

    let by_category = stmt
        .query_map(params![start_date, end_date], |row| {
            Ok(CategorySummary {
                id: row.get(0)?,
                name: row.get(1)?,
                icon: row.get(2)?,
                total: row.get(4)?,
                parent_name: row.get(3)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    let mut stmt = conn.prepare(
        "SELECT date, SUM(amount) as total, COUNT(*) as count
         FROM expenses
         WHERE date >= ?1 AND date <= ?2
         GROUP BY date
         ORDER BY date DESC"
    ).map_err(|e| e.to_string())?;

    let by_day = stmt
        .query_map(params![start_date, end_date], |row| {
            Ok(DaySummary {
                date: row.get(0)?,
                total: row.get(1)?,
                count: row.get(2)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    let (total, count): (f64, i64) = conn
        .query_row(
            "SELECT COALESCE(SUM(amount), 0), COUNT(*) FROM expenses WHERE date >= ?1 AND date <= ?2",
            params![start_date, end_date],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .map_err(|e| e.to_string())?;

    Ok(StatsSummary { by_parent_category, by_category, by_day, total, count })
}

// ========== 导出相关命令 ==========

#[tauri::command]
fn export_csv(
    state: tauri::State<Database>,
    app_handle: tauri::AppHandle,
    start_date: String,
    end_date: String,
) -> Result<serde_json::Value, String> {
    use tauri_plugin_dialog::DialogExt;

    let conn = state.conn.lock().map_err(|e| e.to_string())?;

    let mut stmt = conn.prepare(
        "SELECT e.date, e.amount, c.name, pc.name, e.note
         FROM expenses e
         JOIN categories c ON e.category_id = c.id
         JOIN categories pc ON c.parent_id = pc.id
         WHERE e.date >= ?1 AND e.date <= ?2
         ORDER BY e.date DESC"
    ).map_err(|e| e.to_string())?;

    let rows: Vec<(String, f64, String, String, String)> = stmt
        .query_map(params![start_date, end_date], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, f64>(1)?,
                row.get::<_, String>(2)?,
                row.get::<_, String>(3)?,
                row.get::<_, String>(4)?,
            ))
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    // 构建 CSV 内容
    let mut csv = String::from("\u{FEFF}日期,金额,一级分类,二级分类,备注\n");
    for (date, amount, parent_cat, cat, note) in &rows {
        csv.push_str(&format!("{},{},{},{},\"{}\"\n", date, amount, parent_cat, cat, note));
    }

    // 使用 tauri-plugin-dialog 保存文件
    let default_name = format!("周记导弹_{}_{}.csv", start_date, end_date);
    let file_path = app_handle
        .dialog()
        .file()
        .add_filter("CSV 文件", &["csv"])
        .set_file_name(default_name)
        .blocking_save_file();

    match file_path {
        Some(path) => {
            fs::write(&path, csv).map_err(|e| e.to_string())?;
            Ok(serde_json::json!({"success": true, "path": path.to_string_lossy().to_string()}))
        }
        None => Ok(serde_json::json!({"success": false})),
    }
}

// ========== 应用入口 ==========

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let app_data_dir = app.path().app_data_dir().expect("无法获取数据目录");
            let database = Database::new(app_data_dir);
            app.manage(database);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_categories,
            add_category,
            delete_category,
            add_expense,
            get_expenses,
            delete_expense,
            get_summary,
            export_csv,
        ])
        .run(tauri::generate_context!())
        .expect("启动应用失败");
}
