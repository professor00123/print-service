// 应用状态管理
let currentUser = null;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    console.log('打印服务系统初始化...');

    // 检查文件输入变化
    document.getElementById('file-input').addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            showFilePreview(file);
        }
    });

    // 检查是否已登录（本地存储）
    checkLoginStatus();
});

// 显示文件预览信息
function showFilePreview(file) {
    const fileSize = (file.size / 1024 / 1024).toFixed(2); // MB
    document.getElementById('file-name').textContent = file.name;
    document.getElementById('file-size').textContent = fileSize + ' MB';
    document.getElementById('file-preview').classList.remove('hidden');
}

// 检查登录状态
function checkLoginStatus() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = savedUser;
        showAuthSection(false);
        document.getElementById('welcome-message').textContent = `欢迎回来，${currentUser}！`;
        loadOrderHistory();
    }
}

// 显示消息
function showMessage(message, type = 'info') {
    const messageDiv = document.getElementById('message');
    const alertType = type === 'error' ? 'danger' : type;

    messageDiv.innerHTML = `
        <div class="alert alert-${alertType} alert-dismissible fade show">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;

    // 3秒后自动消失（成功消息）
    if (type === 'success') {
        setTimeout(() => {
            if (messageDiv.innerHTML.includes(message)) {
                messageDiv.innerHTML = '';
            }
        }, 3000);
    }
}

// 登录功能
async function login() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    if (!username || !password) {
        showMessage('请输入用户名和密码', 'error');
        return;
    }

    // TODO: 这里后面会连接 LeanCloud
    // 暂时先用本地存储模拟登录
    const users = JSON.parse(localStorage.getItem('print_users') || '{}');

    if (users[username] && users[username].password === password) {
        currentUser = username;
        localStorage.setItem('currentUser', username);
        showAuthSection(false);
        document.getElementById('welcome-message').textContent = `欢迎回来，${username}！`;
        showMessage('登录成功！', 'success');
        loadOrderHistory();

        // 清空登录表单
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
    } else {
        showMessage('用户名或密码错误', 'error');
    }
}

// 注册功能
async function register() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    if (!username || !password) {
        showMessage('请输入用户名和密码', 'error');
        return;
    }

    if (username.length < 3) {
        showMessage('用户名至少3个字符', 'error');
        return;
    }

    if (password.length < 6) {
        showMessage('密码至少6个字符', 'error');
        return;
    }

    const users = JSON.parse(localStorage.getItem('print_users') || '{}');

    if (users[username]) {
        showMessage('用户名已存在，请选择其他用户名', 'error');
        return;
    }

    // 注册用户（本地存储模拟）
    users[username] = {
        password: password,
        createdAt: new Date().toISOString(),
        orderCount: 0
    };

    localStorage.setItem('print_users', JSON.stringify(users));
    showMessage('注册成功！请登录', 'success');

    // 清空表单
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
}

// 上传文件并创建订单
async function uploadFile() {
    const fileInput = document.getElementById('file-input');
    const notes = document.getElementById('file-notes').value.trim();
    const file = fileInput.files[0];

    if (!file) {
        showMessage('请选择要打印的文件', 'error');
        return;
    }

    // 文件大小检查（最大10MB）
    if (file.size > 10 * 1024 * 1024) {
        showMessage('文件大小不能超过10MB', 'error');
        return;
    }

    // 创建订单（本地存储模拟）
    const orders = JSON.parse(localStorage.getItem('print_orders') || '[]');
    const newOrder = {
        id: Date.now(),
        username: currentUser,
        filename: file.name,
        filesize: file.size,
        fileType: file.type,
        notes: notes,
        status: 'pending',
        createdAt: new Date().toISOString()
    };

    orders.push(newOrder);
    localStorage.setItem('print_orders', JSON.stringify(orders));

    // 更新用户订单计数
    const users = JSON.parse(localStorage.getItem('print_users') || '{}');
    if (users[currentUser]) {
        users[currentUser].orderCount = (users[currentUser].orderCount || 0) + 1;
        localStorage.setItem('print_users', JSON.stringify(users));
    }

    // TODO: 这里后面会改成真实邮件通知
    console.log('📧 新打印订单通知:');
    console.log('   用户:', currentUser);
    console.log('   文件:', file.name);
    console.log('   大小:', (file.size / 1024 / 1024).toFixed(2) + ' MB');
    console.log('   备注:', notes || '无');
    console.log('   时间:', new Date().toLocaleString());

    showMessage(`订单创建成功！文件 "${file.name}" 已提交打印，请等待处理。`, 'success');

    // 重置表单
    resetUploadForm();
    loadOrderHistory();
}

// 重置上传表单
function resetUploadForm() {
    document.getElementById('file-input').value = '';
    document.getElementById('file-notes').value = '';
    document.getElementById('file-preview').classList.add('hidden');
}

// 加载订单历史
function loadOrderHistory() {
    const orders = JSON.parse(localStorage.getItem('print_orders') || '[]');
    const userOrders = orders
        .filter(order => order.username === currentUser)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5); // 只显示最近5条

    const ordersList = document.getElementById('orders-list');
    const orderHistory = document.getElementById('order-history');

    if (userOrders.length > 0) {
        ordersList.innerHTML = userOrders.map(order => `
            <div class="card mb-2">
                <div class="card-body py-2">
                    <div class="d-flex justify-content-between">
                        <div>
                            <strong>${order.filename}</strong>
                            <br>
                            <small class="text-muted">${new Date(order.createdAt).toLocaleString()}</small>
                        </div>
                        <span class="badge bg-warning">${order.status}</span>
                    </div>
                    ${order.notes ? `<small>备注: ${order.notes}</small>` : ''}
                </div>
            </div>
        `).join('');
        orderHistory.classList.remove('hidden');
    } else {
        orderHistory.classList.add('hidden');
    }
}

// 显示/隐藏认证区域
function showAuthSection(show) {
    document.getElementById('auth-section').classList.toggle('hidden', !show);
    document.getElementById('upload-section').classList.toggle('hidden', show);

    if (!show) {
        document.getElementById('order-history').classList.remove('hidden');
    }
}

// 退出登录
function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    showAuthSection(true);
    document.getElementById('order-history').classList.add('hidden');
    showMessage('已安全退出登录', 'info');
}