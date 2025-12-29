import { configDotenv } from 'dotenv';
import jwt from 'jsonwebtoken';

import db from './connectdatabase.js';
const year = new Date().getFullYear();

configDotenv();

// ตรวจสอบสิทธิ์ว่ามีสิทธิ์การเข้าถึงหรือไม่
export const check_permission = async (oid) => {
    const select = 'select e.employee_id, e.employee_code, e.employee_nameen, e.employee_position, e.employee_usertype, e.employee_level, d.department_id, d.department_code, d.department_name from employees e inner join departments d on e.department_id = d.department_id where employee_oid = ?';
    const [result_employee] = await db.connectdatabase.query(select, [oid]);
    if (result_employee.length < 1) {
        return { status: 'noassign' }
    } else if (result_employee[0].employee_usertype === 'admin') {
        const token = jwt.sign({ result_employee: result_employee[0] }, process.env.SECRET_KEY, { expiresIn: '1h' });
        return { status: 'admin', token };
    } else {
        const select_assign = 'select * from assigns where evaluate_id = ?';
        const [result_assign] = await db.connectdatabase_department.query(select_assign, [employee_id]);
        if (result_assign.length > 0) {
            result_employee[0].assign = result_assign[0].assign_kpi;
            const token = jwt.sign({ result_employee }, process.env.SECRET_KEY, { expiresIn: '1h' });
            return { status: 'user', token };
        } else {
            return { status: 'noassign' };
        }
    }
}

// ดึงข้อมูลข้อมูลพนักงานและแผนก
const get_employee_department = async (department_id) => {
    const select_departmentcode = 'select department_code from departments where department_id = ?';
    const [result_departmentcode] = await db.connectdatabase.query(select_departmentcode, [department_id]);
    if (result_departmentcode.length === 0) return [];
    const departmentcode = result_departmentcode[0].department_code;
    const select_department = 'select d.department_id, d.department_code, d.department_name, e.employee_id, e.employee_code, e.employee_nameen from departments d left join employees e ON d.department_id = e.department_id where (? = 10000 or d.department_code between ? and case when mod(?, 10000) = 0 then ? + 9999 else ? end)';
    const [result] = await db.connectdatabase.query(select_department, [departmentcode, departmentcode, departmentcode, departmentcode, departmentcode]);
    return result;
};

// ดึงข้อมูลคะแนนการประเมิน
const get_evaluate_score = async (department_id, year) => {
    if (department_id.length === 0) return [];
    const sql = 'select department_id, evaluate_score, evaluate_year from evaluates where evaluate_year = ? and department_id in (?)';
    const [result_score] = await db.connectdatabase_department.query(sql, [year, department_id]);
    return result_score;
};

// ดึงข้อมูลการ assign การประเมิน
const get_assign = async (employee_id, evaluator_id) => {
    if (employee_id.length === 0) return [];
    const sql = 'select evaluate_id, assign_kpi from assigns where assign_evaluator = ? and evaluate_id in (?)';
    const [result_assign] = await db.connectdatabase_department.query(sql, [evaluator_id, employee_id]);
    return result_assign;
};

// นำข้อมูลมารวมกันเพื่อส่งมา
export const get_department = async (department_id, evaluator_id, year) => {
    try {
        const departments = await get_employee_department(department_id);
        if (departments.length === 0) return [];
        const department_id_all = departments.map(r => r.department_id);
        const employee_id_all = departments.map(r => r.employee_id).filter(Boolean);
        const [evalRows, assignRows] = await Promise.all([
            get_evaluate_score(department_id_all, year),
            get_assign(employee_id_all, evaluator_id)
        ]);
        const evalMap = new Map(evalRows.map(r => [r.department_id, r.evaluate_score]));
        const assignMap = new Map(assignRows.map(r => [r.evaluate_id, r]));
        return departments.map(item => ({
        ...item,
            evaluate_score: evalMap.get(item.department_id) || 0,
            assign_kpi: assignMap.get(item.employee_id)?.assign_kpi ?? ''
        }));
    } catch (err) {
        console.error(err);
        return [];
    }
};

export const get_kpi_only = async (select_year) => {
    const select = 'select * from kpis';
    const [result] = await db.connectdatabase_department.query(select);
    return result;
}

// ดึงการบันทึก KPI
export const get_kpi = async (department_id) => {
    const select = 'select * from kpis k inner join evaluatelists el on el.kpi_id = k.kpi_id inner join evaluates e on e.evaluate_id = el.evaluate_id where k.department_id = ?';
    const [result] = await db.connectdatabase_department.query(select, [department_id]);
    return result;
}

// ดึง KPI ปีก่อนเพื่อทำเลือกนำไป import
export const get_kpi_import = async (department_id) => {
    const select = 'select k.kpi_project, k.kpi_measurement, el.evaluatelist_weight, k.kpi_year from kpis k inner join evaluatelists el on k.kpi_id = el.kpi_id where department_id = ? and kpi_year != ?';
    const [result] = await db.connectdatabase_department.query(select, [department_id, year]);
    return result;
}