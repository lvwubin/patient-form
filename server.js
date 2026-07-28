// 患者信息登记表单 - 后端服务
// 启动方式: node server.js
// 默认端口: 3000

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'patients.json');

// 初始化数据文件
if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2));
}

// 读取数据
function readData() {
    try {
        return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
    } catch {
        return [];
    }
}

// 写入数据
function writeData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// 解析请求体
function parseBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            try { resolve(JSON.parse(body)); } catch { reject(new Error('JSON解析失败')); }
        });
        req.on('error', reject);
    });
}

const server = http.createServer(async (req, res) => {
    // 设置跨域
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    // GET / - 返回表单页面
    if (req.method === 'GET' && req.url === '/') {
        const html = fs.readFileSync(path.join(__dirname, 'form.html'), 'utf-8');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
    }

    // POST /api/patients - 保存患者数据
    if (req.method === 'POST' && req.url === '/api/patients') {
        try {
            const data = await parseBody(req);
            
            // 基本校验
            if (!data.name || !data.patientId || !data.gender || !data.birthday || !data.age) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: false, message: '必填字段缺失' }));
                return;
            }

            const patients = readData();
            patients.push(data);
            writeData(patients);

            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true, message: '保存成功', total: patients.length }));
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: false, message: err.message }));
        }
        return;
    }

    // GET /api/patients - 查看所有数据
    if (req.method === 'GET' && req.url === '/api/patients') {
        const patients = readData();
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: true, total: patients.length, data: patients }));
        return;
    }

    // GET /api/patients/export - 导出CSV
    if (req.method === 'GET' && req.url === '/api/patients/export') {
        const patients = readData();
        const headers = '姓名,ID,性别,生日,年龄,身高(cm),体重(kg),提交时间\n';
        const rows = patients.map(p => 
            `${p.name},${p.patientId},${p.gender},${p.birthday},${p.age},${p.height||''},${p.weight||''},${p.submitTime}`
        ).join('\n');
        
        res.writeHead(200, { 
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': 'attachment; filename=patients.csv'
        });
        // 加BOM让Excel正确识别中文
        res.end('\uFEFF' + headers + rows);
        return;
    }

    // 404
    res.writeHead(404);
    res.end('Not Found');
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`患者信息登记服务已启动`);
    console.log(`表单页面: http://localhost:${PORT}/`);
    console.log(`数据接口: http://localhost:${PORT}/api/patients`);
    console.log(`导出数据: http://localhost:${PORT}/api/patients/export`);
    console.log(`数据文件: ${DATA_FILE}`);
    console.log(`\n提示: 如需外网访问，请使用内网穿透工具(如 ngrok)或将此服务部署到服务器`);
});
