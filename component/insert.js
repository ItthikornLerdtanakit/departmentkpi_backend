import db from './connectdatabase.js';

// เมื่อมีการบันทึกหัวข้อ KPI แล้วจะทำการบันทึกการประเมินที่เป็นค่า Default ไว้ก่อน
export const save_kpi = async (item) => {
    const { project, measurement, department, evaluator } = item;
    const insert_kpi = 'insert into kpis (kpi_project, kpi_measurement, department_id, evaluator_id) values (?, ?, ?, ?)';
    const result_kpi = await db.connectdatabase_department.query(insert_kpi, [project, measurement, department, evaluator]);
    if (result_kpi.affectedRows) {
        const insert_eval = 'insert into evaluates (department_id, evaluate_score) values (?, ?) on duplicate key update evaluate_id = last_insert_id(evaluate_id)';
        const [result_eval] = await db.connectdatabase_department.query(insert_eval, [department, 0]);
        const result = await save_evaluate_list(0, result_kpi.insertId, result_eval.insertId);
        return result;
    }
}

// เมื่อมีการบันทึกหัวข้อ KPI แล้วจะทำการบันทึกการประเมินที่เป็นค่า Default ไว้ก่อน (บันทึกหลายรายการ)
export const save_import_kpi = async (item) => {
    const { departmentkpi, department, evaluator } = item;
    const insert_kpi = 'insert into kpis (kpi_project, kpi_measurement, department_id, evaluator_id) values (?, ?, ?, ?)';
    const insert_eval = 'insert into evaluates (department_id, evaluate_score) values (?, ?) on duplicate key update evaluate_id = last_insert_id(evaluate_id)';
    const runQuery = async (sql, params) => {
        const [result] = await db.connectdatabase_department.query(sql, params);
        return result;
    };
    const promises = departmentkpi.map(async (kpi) => {
        const result_kpi = await runQuery(insert_kpi, [kpi.kpi_project, kpi.kpi_measurement, department, evaluator]);
        if (!result_kpi.affectedRows) throw new Error('Insert KPI failed');
        const result_eval = await runQuery(insert_eval, [department, 0]);
        await save_evaluate_list(kpi.evaluatelist_weight, result_kpi.insertId, result_eval.insertId);
        return 'success';
    });
    // รอทั้งหมดเสร็จ แล้ว return แค่ success เดียว
    await Promise.all(promises);
    return 'success';
};



// แล้วบันทึกข้อทูล Default ของหัวข้อการประเมินในแต่ละข้อของ KPI ไว้ก่อน
const save_evaluate_list = async (weight, kpi_id, evaluate_id) => {
    const textkpi = 'evaluatelist_';
    const fields = ['weight', 'target1', 'target2', 'target3', 'target4', 'target5', 'apq1', 'apq2', 'apq3', 'apq4', 'finalresult', 'targetresult', 'remarkq1', 'remarkq2', 'remarkq3', 'remarkq4', 'remarkfinal'];
    const columns = `(${fields.map(f => textkpi + f).join(', ')}, kpi_id, evaluate_id)`;
    const placeholders = `(${fields.map(() => '?').join(', ')}, ?, ?)`;
    const values = [weight, '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', 0, '-', '-', '-', '-', '-', kpi_id, evaluate_id];
    const insert_evallist = `insert into evaluatelists ${columns} values ${placeholders}`;
    const [result] = await db.connectdatabase_department.query(insert_evallist, values)
    if (result.affectedRows > 0) {
        return 'success';
    } else {
        return 'fail';
    }
}

// บันทึกการ assing ให้พนักงาน
export const save_assign = async (assign) => {
    const promises = assign.map(async (item) => {
        if (item.assign_kpi === '') {
            const deletes = 'delete from assigns where evaluate_id = ? and assign_evaluator = ?';
            const [result] = await db.connectdatabase_department.query(deletes, [item.evaluate_id, item.assign_evaluator]);
            return result.affectedRows > 0 ? 'success' : 'fail';
        } else {
            const insert = 'insert into assigns (evaluate_id, assign_evaluator, assign_kpi) values (?, ?, ?)';
            const [result] = await db.connectdatabase_department.query(insert, [item.evaluate_id, item.assign_evaluator, item.assign_kpi]);
            return result.affectedRows > 0 ? 'success' : 'fail';
        } 
    });
    await Promise.all(promises);
    return 'success'
}