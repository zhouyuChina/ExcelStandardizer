// 创建测试Excel文件的脚本（包含大数据测试）
const XLSX = require('xlsx');
const path = require('path');

// 创建小数据测试文件
function createSmallTestFile() {
  const testData = [
    // 标题行
    ['Name', 'Chinese Name', 'Phone', 'Email', 'Address', 'City', 'Age', 'Gender', 'First Name', 'Last Name', 'Birth Date', 'Extra Column'],
    // 数据行 - 包含拼音格式的英文名进行测试
    ['Li Ming', '李明', '13812345678', 'john@example.com', '123 Main St', 'Shanghai', '25', 'Male', 'Li', 'Ming', '1999-01-15', 'Extra Data 1'],
    ['Wang Meili', '王美麗', '15987654321', 'mary@example.com', '456 Oak Ave', 'Beijing', '30', 'Female', 'Wang', 'Meili', '1994-05-20', 'Extra Data 2'],
    ['Zhang Wei', '', '18765432109', 'david@example.com', '789 Pine St', 'Guangzhou', '28', 'Male', 'Zhang', 'Wei', '1996-12-03', 'Extra Data 3'],
    ['Liu Xiulan', '', '13298765432', 'sarah@example.com', '321 Elm St', 'Shenzhen', '26', 'Female', 'Liu', 'Xiulan', '1998-08-10', 'Extra Data 4'],
    ['Chen Jianguo', '陳建國', '15534567890', 'michael@example.com', '654 Maple Ave', 'Hangzhou', '32', 'Male', 'Chen', 'Jianguo', '1992-03-25', 'Extra Data 5'],
    ['John Smith', '', '13698745632', 'john.smith@example.com', '888 Oak St', 'Tianjin', '29', 'Male', 'John', 'Smith', '1995-07-18', 'Extra Data 6']
  ];

  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.aoa_to_sheet(testData);
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Small_TestData');

  const filePath = path.join(__dirname, 'test_small.xlsx');
  XLSX.writeFile(workbook, filePath);
  console.log(`小数据测试文件已创建: ${filePath}`);
  console.log('📝 包含拼音测试数据：Li Ming, Wang Meili, Zhang Wei, Liu Xiulan, Chen Jianguo');
}

// 创建中等数据测试文件（5000行）
function createMediumTestFile() {
  const headers = ['Name', 'Chinese Name', 'Phone', 'Email', 'Address', 'City', 'Age', 'Gender', 'First Name', 'Last Name', 'Birth Date', 'ID Card', 'Occupation'];
  const testData = [headers];
  
  const names = ['John', 'Mary', 'David', 'Sarah', 'Michael', 'Lisa', 'Tom', 'Emily', 'James', 'Anna'];
  const lastNames = ['Smith', 'Johnson', 'Wilson', 'Brown', 'Davis', 'Miller', 'Taylor', 'Anderson', 'Thomas', 'Jackson'];
  const chineseNames = ['李明', '王美麗', '陳大衛', '林小芳', '張偉明', '劉思雨', '黃建國', '趙麗華', '周志強', '吳美玲'];
  const cities = ['Shanghai', 'Beijing', 'Guangzhou', 'Shenzhen', 'Hangzhou', 'Nanjing', 'Wuhan', 'Chengdu', 'Xi\'an', 'Tianjin'];
  const occupations = ['Engineer', 'Teacher', 'Doctor', 'Manager', 'Designer', 'Analyst', 'Developer', 'Consultant', 'Researcher', 'Specialist'];
  
  for (let i = 1; i <= 5000; i++) {
    const firstName = names[i % names.length];
    const lastName = lastNames[i % lastNames.length];
    const fullName = `${firstName} ${lastName}`;
    const chineseName = chineseNames[i % chineseNames.length];
    const age = 20 + (i % 50);
    const phone = `138${String(i).padStart(8, '0')}`;
    const email = `user${i}@example.com`;
    const city = cities[i % cities.length];
    const occupation = occupations[i % occupations.length];
    
    testData.push([
      fullName,
      chineseName,
      phone,
      email,
      `Address ${i}`,
      city,
      age,
      i % 2 === 0 ? 'Male' : 'Female',
      firstName,
      lastName,
      `199${(i % 10)}-0${(i % 9) + 1}-${String((i % 28) + 1).padStart(2, '0')}`,
      `ID${String(i).padStart(10, '0')}`,
      occupation
    ]);
  }

  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.aoa_to_sheet(testData);
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Medium_TestData');

  const filePath = path.join(__dirname, 'test_medium_5k.xlsx');
  XLSX.writeFile(workbook, filePath);
  console.log(`中等数据测试文件已创建: ${filePath} (5,000行)`);
}

// 创建大数据测试文件（50000行）
function createLargeTestFile() {
  const headers = ['Name', 'Chinese Name', 'Phone', 'Email', 'Address', 'City', 'Age', 'Gender', 'First Name', 'Last Name', 'Birth Date', 'ID Card', 'Passport', 'Occupation', 'Education', 'Salary'];
  const testData = [headers];
  
  const names = ['John', 'Mary', 'David', 'Sarah', 'Michael', 'Lisa', 'Tom', 'Emily', 'James', 'Anna', 'Robert', 'Jennifer', 'William', 'Elizabeth', 'Richard'];
  const lastNames = ['Smith', 'Johnson', 'Wilson', 'Brown', 'Davis', 'Miller', 'Taylor', 'Anderson', 'Thomas', 'Jackson', 'White', 'Harris', 'Martin', 'Thompson', 'Garcia'];
  const chineseNames = ['李明', '王美麗', '陳大衛', '林小芳', '張偉明', '劉思雨', '黃建國', '趙麗華', '周志強', '吳美玲', '徐國強', '孫麗娟', '馬建華', '朱小紅', '胡志偉'];
  const cities = ['Shanghai', 'Beijing', 'Guangzhou', 'Shenzhen', 'Hangzhou', 'Nanjing', 'Wuhan', 'Chengdu', 'Xi\'an', 'Tianjin', 'Qingdao', 'Dalian', 'Xiamen', 'Suzhou', 'Ningbo'];
  const occupations = ['Engineer', 'Teacher', 'Doctor', 'Manager', 'Designer', 'Analyst', 'Developer', 'Consultant', 'Researcher', 'Specialist', 'Architect', 'Coordinator', 'Administrator', 'Supervisor', 'Director'];
  const educations = ['Bachelor', 'Master', 'PhD', 'High School', 'Associate', 'Certificate', 'Diploma'];
  
  console.log('开始生成大数据文件，请稍候...');
  
  for (let i = 1; i <= 50000; i++) {
    const firstName = names[i % names.length];
    const lastName = lastNames[i % lastNames.length];
    const fullName = `${firstName} ${lastName}`;
    const chineseName = chineseNames[i % chineseNames.length];
    const age = 18 + (i % 60);
    const phone = `138${String(i).padStart(8, '0')}`;
    const email = `user${i}@company${(i % 100) + 1}.com`;
    const city = cities[i % cities.length];
    const occupation = occupations[i % occupations.length];
    const education = educations[i % educations.length];
    const salary = 30000 + (i % 200000);
    
    testData.push([
      fullName,
      chineseName,
      phone,
      email,
      `${i} Business Street, Floor ${(i % 50) + 1}`,
      city,
      age,
      i % 2 === 0 ? 'Male' : 'Female',
      firstName,
      lastName,
      `19${60 + (i % 40)}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
      `${city.substring(0, 2).toUpperCase()}${String(i).padStart(12, '0')}`,
      `P${String(i).padStart(8, '0')}`,
      occupation,
      education,
      salary
    ]);
    
    // 每10000行显示进度
    if (i % 10000 === 0) {
      console.log(`已生成 ${i} 行数据...`);
    }
  }

  console.log('正在写入Excel文件...');
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.aoa_to_sheet(testData);
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Large_TestData');

  const filePath = path.join(__dirname, 'test_large_50k.xlsx');
  XLSX.writeFile(workbook, filePath);
  console.log(`大数据测试文件已创建: ${filePath} (50,000行)`);
}

// 创建超大数据测试文件（100万行）
function createXLargeTestFile() {
  const headers = ['Name', 'Chinese Name', 'Phone', 'Email', 'Address', 'City', 'Age', 'Gender', 'First Name', 'Last Name', 'Birth Date', 'ID Card', 'Passport', 'Occupation', 'Education', 'Salary', 'Department', 'Hire Date', 'Manager', 'Status'];
  const testData = [headers];
  
  const names = ['John', 'Mary', 'David', 'Sarah', 'Michael', 'Lisa', 'Tom', 'Emily', 'James', 'Anna', 'Robert', 'Jennifer', 'William', 'Elizabeth', 'Richard', 'Patricia', 'Charles', 'Linda', 'Christopher', 'Barbara'];
  const lastNames = ['Smith', 'Johnson', 'Wilson', 'Brown', 'Davis', 'Miller', 'Taylor', 'Anderson', 'Thomas', 'Jackson', 'White', 'Harris', 'Martin', 'Thompson', 'Garcia', 'Martinez', 'Robinson', 'Clark', 'Rodriguez', 'Lewis'];
  const chineseNames = ['李明', '王美麗', '陳大衛', '林小芳', '張偉明', '劉思雨', '黃建國', '趙麗華', '周志強', '吳美玲', '徐國強', '孫麗娟', '馬建華', '朱小紅', '胡志偉', '郭美娜', '何志明', '羅小蓮', '梁國華', '謝美儀'];
  const cities = ['Shanghai', 'Beijing', 'Guangzhou', 'Shenzhen', 'Hangzhou', 'Nanjing', 'Wuhan', 'Chengdu', 'Xi\'an', 'Tianjin', 'Qingdao', 'Dalian', 'Xiamen', 'Suzhou', 'Ningbo', 'Fuzhou', 'Hefei', 'Changsha', 'Kunming', 'Harbin'];
  const occupations = ['Engineer', 'Teacher', 'Doctor', 'Manager', 'Designer', 'Analyst', 'Developer', 'Consultant', 'Researcher', 'Specialist', 'Architect', 'Coordinator', 'Administrator', 'Supervisor', 'Director', 'Scientist', 'Technician', 'Programmer', 'Accountant', 'Sales Rep'];
  const educations = ['Bachelor', 'Master', 'PhD', 'High School', 'Associate', 'Certificate', 'Diploma', 'MBA', 'Professional', 'Vocational'];
  const departments = ['Engineering', 'Marketing', 'Sales', 'HR', 'Finance', 'Operations', 'IT', 'Research', 'Customer Service', 'Legal', 'Production', 'Quality', 'Logistics', 'Planning', 'Design'];
  const statuses = ['Active', 'Inactive', 'On Leave', 'Probation', 'Contract', 'Full-time', 'Part-time', 'Temporary', 'Consultant', 'Retired'];
  
  console.log('开始生成100万行超大数据文件，这可能需要几分钟时间...');
  console.log('⚠️  警告：此操作将创建一个非常大的文件，请确保有足够的磁盘空间（约400MB+）');
  
  const BATCH_SIZE = 50000; // 每批生成5万行，减少内存压力
  const TOTAL_ROWS = 1000000;
  
  for (let batch = 0; batch < TOTAL_ROWS / BATCH_SIZE; batch++) {
    const batchStart = batch * BATCH_SIZE + 1;
    const batchEnd = Math.min((batch + 1) * BATCH_SIZE, TOTAL_ROWS);
    
    console.log(`生成批次 ${batch + 1}/${TOTAL_ROWS / BATCH_SIZE}: ${batchStart} - ${batchEnd} 行`);
    
    for (let i = batchStart; i <= batchEnd; i++) {
      const firstName = names[i % names.length];
      const lastName = lastNames[i % lastNames.length];
      const fullName = `${firstName} ${lastName}`;
      const chineseName = chineseNames[i % chineseNames.length];
      const age = 18 + (i % 65);
      const phone = `138${String(i).padStart(8, '0')}`;
      const email = `user${i}@company${(i % 500) + 1}.com`;
      const city = cities[i % cities.length];
      const occupation = occupations[i % occupations.length];
      const education = educations[i % educations.length];
      const department = departments[i % departments.length];
      const status = statuses[i % statuses.length];
      const salary = 30000 + (i % 500000);
      
      const birthYear = 1950 + (i % 50);
      const birthMonth = (i % 12) + 1;
      const birthDay = (i % 28) + 1;
      const hireYear = 2000 + (i % 25);
      const hireMonth = (i % 12) + 1;
      const hireDay = (i % 28) + 1;
      
      testData.push([
        fullName,
        chineseName,
        phone,
        email,
        `${i} Business District, Tower ${(i % 50) + 1}, Floor ${(i % 30) + 1}`,
        city,
        age,
        i % 2 === 0 ? 'Male' : 'Female',
        firstName,
        lastName,
        `${birthYear}-${String(birthMonth).padStart(2, '0')}-${String(birthDay).padStart(2, '0')}`,
        `${city.substring(0, 2).toUpperCase()}${String(i).padStart(14, '0')}`,
        `P${String(i).padStart(9, '0')}`,
        occupation,
        education,
        salary,
        department,
        `${hireYear}-${String(hireMonth).padStart(2, '0')}-${String(hireDay).padStart(2, '0')}`,
        `Manager${(i % 1000) + 1}`,
        status
      ]);
    }
    
    // 每完成一个批次清理一下内存
    if (global.gc) {
      global.gc();
    }
  }

  console.log('数据生成完成，开始写入Excel文件...');
  console.log('⚠️  文件写入可能需要较长时间，请耐心等待...');
  
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.aoa_to_sheet(testData);
  XLSX.utils.book_append_sheet(workbook, worksheet, 'XLarge_1M_TestData');

  const filePath = path.join(__dirname, 'test_xlarge_1M.xlsx');
  
  try {
    XLSX.writeFile(workbook, filePath);
    console.log(`🎉 超大数据测试文件已创建: ${filePath} (1,000,000行)`);
    
    // 检查生成的文件大小
    const fs = require('fs');
    const stats = fs.statSync(filePath);
    const fileSizeInMB = stats.size / (1024 * 1024);
    console.log(`📊 文件大小: ${fileSizeInMB.toFixed(2)} MB`);
    
    if (fileSizeInMB > 400) {
      console.log('⚠️  警告：文件非常大，可能接近或超过系统处理限制');
    }
    
  } catch (error) {
    console.error('❌ 文件创建失败:', error.message);
    console.log('💡 建议：尝试减少数据量或检查可用磁盘空间');
  }
}
// 根据命令行参数决定创建哪个文件
const args = process.argv.slice(2);
const size = args[0] || 'small';

switch (size) {
  case 'small':
    createSmallTestFile();
    break;
  case 'medium':
    createMediumTestFile();
    break;
  case 'large':
    createLargeTestFile();
    break;
  case 'xlarge':
  case 'stress':
  case '1m':
    console.log('🚀 启动100万数据压力测试模式');
    console.log('⚠️  请确保系统有足够的内存（建议8GB+）和磁盘空间（500MB+）');
    
    // 给用户一个确认机会
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    rl.question('是否继续创建100万数据的测试文件？ (y/N): ', (answer) => {
      if (answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes') {
        console.log('📈 开始压力测试...');
        createXLargeTestFile();
      } else {
        console.log('操作已取消');
      }
      rl.close();
    });
    break;
  case 'all':
    createSmallTestFile();
    createMediumTestFile();
    createLargeTestFile();
    console.log('⚠️  跳过超大文件创建，如需要请单独运行: node test_excel_creator.js xlarge');
    break;
  default:
    console.log('使用方法: node test_excel_creator.js [small|medium|large|xlarge|all]');
    console.log('  small:  创建小数据文件 (5行)');
    console.log('  medium: 创建中等数据文件 (5,000行)');
    console.log('  large:  创建大数据文件 (50,000行)');
    console.log('  xlarge: 创建超大数据文件 (1,000,000行) - 压力测试');
    console.log('  all:    创建所有测试文件（不包括超大文件）');
    console.log('');
    console.log('📈 压力测试说明:');
    console.log('  - xlarge 将创建100万行数据，文件大小约400MB');
    console.log('  - 需要较长时间（可能5-15分钟）');
    console.log('  - 建议在足够内存的设备上运行');
}