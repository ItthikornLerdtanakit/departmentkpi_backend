import express from 'express';
import { configDotenv } from 'dotenv';
import cors from 'cors';
import bodyparser from 'body-parser';

import { check_permission, get_department, get_kpi_only, get_kpi, get_kpi_import } from './component/select.js';
import { save_assign, save_kpi, save_import_kpi } from './component/insert.js';
import { update_evaluate_list } from './component/update.js';

configDotenv();
const ipaddress = process.env.IPADDRESS.split(',');
const app = express();
const port = 5503;

app.use(cors({
    origin: ipaddress,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept']
}));
app.use(express.urlencoded({ extended: false }));
app.use(bodyparser.json());
app.use(cors());

// ตรวจสอบสิทธิ์ว่ามีสิทธิ์การเข้าถึงหรือไม่
app.post(process.env.CHECK_PERMISSION, async (req, res) => {
    try {
        const result = await check_permission(req.body.oid);
        res.send(result);
    } catch (error) {
        console.error(error);
    }
});

// สำหรับดึงรายชื่อ Department
app.post(process.env.GET_HOME_PAGE, async (req, res) => {
    try {
        const result_department = await get_department(req.body.department_id, req.body.evaluator_id);
        const result_kpi = await get_kpi_only(req.body.select_year);
        const result_kpihistory = await get_kpi_import(req.body.department_id);
        res.send({ result_department, result_kpi, result_kpihistory });
    } catch (error) {
        console.error(error);
    }
});

// บันทึกการ assing ให้พนักงาน
app.post(process.env.SAVE_ASSIGN, async (req, res) => {
    try {
        const result = await save_assign(req.body.assign);
        res.send(result);
    } catch (error) {
        console.error(error);
    }
});

// ดึงหัวข้อ KPI
app.post(process.env.GET_KPI, async (req, res) => {
    try {
        const result = await get_kpi(req.body.department_id);
        res.send(result);
    } catch (error) {
        console.error(error);
    }
});

// บันทึกหัวข้อ KPI
app.post(process.env.SAVE_KPI, async (req, res) => {
    try {
        const result = await save_kpi(req.body);
        res.send(result);
    } catch (error) {
        console.error(error);
    }
});

// ดึงข้อมูล Department KPI จาก ปีก่อน
app.post(process.env.IMPORT_KPI, async (req, res) => {
    try {
        const result = await get_kpi_import(req.body.department_id);
        res.send(result);
    } catch (error) {
        console.error(error);
    }
});

// บันทึกหัวข้อ KPI (แบบ Import)
app.post(process.env.SAVE_IMPORT_KPI, async (req, res) => {
    try {
        const result = await save_import_kpi(req.body);
        res.send(result);
    } catch (error) {
        console.error(error);
    }
});

// บันทึกการประเมิน
app.post(process.env.UPDATE_EVALUATE, async (req, res) => {
    try {
        const result = await update_evaluate_list(req.body.departmentkpi);
        res.send(result);
    } catch (error) {
        console.error(error);
    }
});



app.listen(port, () => console.log(`Server Running On URL http://localhost:${port}`));