import db from './connectdatabase.js';

// อัพเดทการประเมินเมื่อมีแผนกเข้ามาทำ
export const update_evaluate_list = (departmentkpi) => {
    const textkpi = 'evaluatelist_';
    const fields = ['weight', 'target1', 'target2', 'target3', 'target4', 'target5', 'apq1', 'apq2', 'apq3', 'apq4', 'finalresult', 'targetresult', 'remarkq1', 'remarkq2', 'remarkq3', 'remarkq4', 'remarkfinal'];
    const setClause = fields.map(f => `${textkpi}${f} = ?`).join(', ');
    let totalscore = 0;
    const promises = departmentkpi.map(item => {
        totalscore += Number(item.evaluatelist_targetresult) || 0;
        return new Promise((resolve, reject) => {
            const update_eval_list = `update evaluatelists set ${setClause} where kpi_id = ? and evaluate_id = ?`;
            db.connectdatabase_department.query(update_eval_list, [item.evaluatelist_weight, item.evaluatelist_target1, item.evaluatelist_target2, item.evaluatelist_target3, item.evaluatelist_target4, item.evaluatelist_target5, item.evaluatelist_apq1, item.evaluatelist_apq2, item.evaluatelist_apq3, item.evaluatelist_apq4, item.evaluatelist_finalresult, item.evaluatelist_targetresult, item.evaluatelist_remarkq1, item.evaluatelist_remarkq2, item.evaluatelist_remarkq3, item.evaluatelist_remarkq4, item.evaluatelist_remarkfinal, item.kpi_id, item.evaluate_id], (error_evallist, result_evallist) => {
                if (error_evallist) {
                    reject(error_evallist);
                } else if (result_evallist.affectedRows > 0) {
                    resolve(result_evallist);
                }
            });
        });
    });
    const avg = totalscore / departmentkpi.length;
    // รันทั้งหมด แล้ว return success แค่ครั้งเดียว
    return Promise.all(promises).then(() => {
        return new Promise((resolve, reject) => {
            const update = 'update evaluates set evaluate_score = ? where department_id = ? and evaluate_id = ?';
            db.connectdatabase_department.query(update, [avg, departmentkpi[0].department_id, departmentkpi[0].evaluate_id], (error_score, _) => {
                if (error_score) reject(error_score);
                else resolve('success');
            });
        });
    });
}