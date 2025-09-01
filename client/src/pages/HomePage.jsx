import { useState } from "react";
import Card from "../components/Card.jsx";
import Button from "../components/Button.jsx";
import Input from "../components/Input.jsx";
import Select from "../components/Select.jsx";
import Alert from "../components/Alert.jsx";
import StepIndicator from "../components/StepIndicator.jsx";

export default function HomePage() {
  const [selectedCountry, setSelectedCountry] = useState('');
  const [userName, setUserName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState('');

  // 国家列表（包含国际区号）
  const countries = [
    { value: 'US', label: '美国', code: '+1' },
    { value: 'CA', label: '加拿大', code: '+1' },
    { value: 'UK', label: '英国', code: '+44' },
    { value: 'MY', label: '马来西亚', code: '+60' },
    { value: 'HK', label: '香港', code: '+852' },
    { value: 'AU', label: '澳大利亚', code: '+61' },
  ];

  // 获取当前选择的国家信息
  const getCurrentCountryInfo = () => {
    return countries.find(country => country.value === selectedCountry);
  };

  // 步骤配置
  const steps = [
    { title: '选择国家', description: '选择对应的国家标准' },
    { title: '输入姓名', description: '输入处理人员姓名' },
    { title: '上传文件', description: '选择Excel文件' },
    { title: '导出文件', description: '生成标准化文件' },
  ];

  // 计算当前步骤
  const getCurrentStep = () => {
    if (!selectedCountry) return 0;
    if (!userName.trim()) return 1;
    if (!selectedFile) return 2;
    return 3;
  };

  const handleFileSelect = async () => {
    try {
      // 调用Electron文件选择对话框
      const result = await window.electronAPI.selectExcelFile();
      if (result && !result.canceled) {
        setSelectedFile(result.filePath);
        setMessage(`已选择文件: ${result.fileName}`);
      }
    } catch (err) {
      setMessage('文件选择失败: ' + err.message);
    }
  };

  const handleFileRemove = () => {
    setSelectedFile(null);
    setMessage('文件已清除');
  };

  const handleExport = async () => {
    if (!selectedCountry) {
      setMessage('请选择国家');
      return;
    }
    if (!userName.trim()) {
      setMessage('请输入姓名');
      return;
    }
    if (!selectedFile) {
      setMessage('请先上传Excel文件');
      return;
    }

    setProcessing(true);
    try {
      // 调用Electron导出功能
      const result = await window.electronAPI.exportStandardizedExcel({
        country: selectedCountry,
        userName: userName.trim(),
        filePath: selectedFile
      });
      
      if (result.success) {
        setMessage(`文件已成功导出到: ${result.exportPath}`);
      } else {
        setMessage('导出失败: ' + result.error);
      }
    } catch (err) {
      setMessage('导出失败: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen py-8 px-4 px-responsive page-enter">
      <div className="max-w-4xl mx-auto">
        {/* 页面标题和描述 */}
        <div className="text-center mb-8">
          <h2 className="text-3xl text-responsive font-bold text-gray-900 mb-4">Excel 文件标准化处理</h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            按照国际标准快速处理和标准化您的Excel文件，支持多种国家标准格式
          </p>
        </div>

        {/* 步骤指示器 */}
        <Card className="mb-8 card-hover">
          <StepIndicator steps={steps} currentStep={getCurrentStep()} />
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 grid-responsive">
          {/* 主要表单区域 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 国家选择 */}
            <Card className="card-hover">
              <div className="flex items-center mb-4">
                <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full text-sm font-bold mr-4">
                  1
                </div>
                <h3 className="text-lg font-semibold text-gray-900">选择国家标准</h3>
              </div>
              <Select
                options={countries}
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                placeholder="请选择国家"
                required
                helpText="选择对应的国家标准格式"
              />
              
              {/* 固定高度的信息卡片区域，避免页面抖动 */}
              <div className="mt-4 h-20">
                {selectedCountry ? (
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg h-full flex items-center animate-fadeIn">
                    <div className="flex items-center justify-between w-full">
                      <div>
                        <p className="text-sm font-medium text-blue-900">当前选择的国家：</p>
                        <p className="text-lg font-bold text-blue-700">{getCurrentCountryInfo()?.label}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-blue-900">国际区号：</p>
                        <p className="text-2xl font-bold text-blue-700">{getCurrentCountryInfo()?.code}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 border-2 border-dashed border-gray-200 rounded-lg h-full flex items-center justify-center">
                    <p className="text-sm text-gray-400">选择国家后将显示相关信息</p>
                  </div>
                )}
              </div>
            </Card>

            {/* 姓名输入 */}
            <Card className="card-hover">
              <div className="flex items-center mb-4">
                <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full text-sm font-bold mr-3">
                  2
                </div>
                <h3 className="text-lg font-semibold text-gray-900">输入处理人员信息</h3>
              </div>
              <Input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="请输入您的姓名"
                required
                helpText="用于标识文件处理人员"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                }
              />
            </Card>

            {/* 文件上传 */}
            <Card className="card-hover">
              <div className="flex items-center mb-4">
                <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full text-sm font-bold mr-3">
                  3
                </div>
                <h3 className="text-lg font-semibold text-gray-900">上传Excel文件</h3>
              </div>
              <div className="space-y-4">
                <Button
                  onClick={handleFileSelect}
                  variant="outline"
                  size="lg"
                  className="w-full"
                  icon={
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  }
                >
                  选择Excel文件
                </Button>
                
                {/* 固定高度的文件状态显示区域，避免页面抖动 */}
                <div className="h-16 mt-2">
                  {selectedFile ? (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-lg h-full flex items-center justify-between animate-fadeIn">
                      <div className="flex items-center">
                        <svg className="w-4 h-4 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <div>
                          <p className="text-xs font-medium text-green-700">文件已选择:</p>
                          <p className="text-sm text-green-700 truncate max-w-xs">{selectedFile.split('/').pop()}</p>
                        </div>
                      </div>
                      <button
                        onClick={handleFileRemove}
                        className="flex-shrink-0 ml-2 p-1 hover:bg-green-100 rounded-full transition-colors"
                        title="清除文件"
                      >
                        <svg className="w-4 h-4 text-green-600 hover:text-green-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ) : (
                    <div className="p-3 border-2 border-dashed border-gray-200 rounded-lg h-full flex items-center justify-center">
                      <p className="text-sm text-gray-400">选择文件后将显示文件信息</p>
                    </div>
                  )}
                </div>
              </div>
            </Card>

            {/* 导出按钮 */}
            <Card className="card-hover">
              <div className="flex items-center mb-4">
                <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full text-sm font-bold mr-3">
                  4
                </div>
                <h3 className="text-lg font-semibold text-gray-900">导出标准化文件</h3>
              </div>
              <Button
                onClick={handleExport}
                disabled={!selectedCountry || !userName.trim() || !selectedFile}
                loading={processing}
                variant="success"
                size="lg"
                className="w-full"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                }
              >
                导出标准化文件
              </Button>
            </Card>

            {/* 消息显示 - 居中显示且自动关闭 */}
            {message && (
              <Alert 
                type={message.includes('成功') || message.includes('已选择') || message.includes('已清除') ? 'success' : 'error'}
                onClose={() => setMessage('')}
                centered={true}
                autoClose={true}
                autoCloseDelay={3000}
              >
                {message}
              </Alert>
            )}
          </div>

          {/* 侧边栏 - 使用说明和统计 */}
          <div className="space-y-6">
            {/* 使用说明 */}
            <Card className="card-hover">
              <div className="flex items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">使用说明</h3>
              </div>
              <ol className="space-y-3 text-sm text-gray-600">
                <li className="flex items-start">
                  <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-100 text-blue-600 rounded-full text-xs font-bold mr-3 mt-0.5">1</span>
                  <div className="mt-1">
                    <strong className="text-gray-900">选择国家标准</strong>
                  </div>
                </li>
                <li className="flex items-start">
                  <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-100 text-blue-600 rounded-full text-xs font-bold mr-3 mt-0.5">2</span>
                  <div className="mt-1">
                    <strong className="text-gray-900">输入处理人员姓名</strong>
                  </div>
                </li>
                <li className="flex items-start">
                  <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-100 text-blue-600 rounded-full text-xs font-bold mr-3 mt-0.5">3</span>
                  <div className="mt-1">
                    <strong className="text-gray-900">上传Excel文件</strong>
                  </div>
                </li>
                <li className="flex items-start">
                  <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-100 text-blue-600 rounded-full text-xs font-bold mr-3 mt-0.5">4</span>
                  <div className="mt-1">
                    <strong className="text-gray-900">导出标准化文件</strong>
                  </div>
                </li>
              </ol>
            </Card>

            {/* 支持的格式 */}
            <Card className="card-hover">
              <div className="flex items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">支持格式</h3>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                  <span>Excel 2007+ (.xlsx)</span>
                </div>
                <div className="flex items-center">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                  <span>Excel 97-2003 (.xls)</span>
                </div>
                <div className="flex items-center">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                  <span>最大文件大小: 100MB</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
