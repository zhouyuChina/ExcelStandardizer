import { useState, useEffect } from "react";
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
  
  // 新增状态：进度相关
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [fileAnalysis, setFileAnalysis] = useState(null);
  const [showProgressDetails, setShowProgressDetails] = useState(false);
  
  // 新增状态：诊断相关
  const [showDiagnosis, setShowDiagnosis] = useState(false);
  const [diagnosisData, setDiagnosisData] = useState(null);
  const [diagnosing, setDiagnosing] = useState(false);

  // 新增状态：拆分相关
  const [splitting, setSplitting] = useState(false);
  const [splitProgress, setSplitProgress] = useState(0);
  const [splitMessage, setSplitMessage] = useState('');
  const [showSplitProgress, setShowSplitProgress] = useState(false);

  // 国家列表（包含国际区号）
  const countries = [
    { value: 'US', label: '美国', code: '+1' },
    { value: 'CA', label: '加拿大', code: '+1' },
    { value: 'UK', label: '英国', code: '+44' },
    { value: 'MY', label: '马来西亚', code: '+60' },
    { value: 'HK', label: '香港', code: '+852' },
    { value: 'AU', label: '澳大利亚', code: '+61' },
    { value: 'JP', label: '日本', code: '+81' },
  ];

  // 进度监听设置
  useEffect(() => {
    // 设置进度监听
    window.electronAPI.onExportProgress((progressData) => {
      setProgress(progressData.progress || 0);
      setProgressMessage(progressData.message || '');

      if (progressData.type === 'analysis' && progressData.analysis) {
        setFileAnalysis(progressData.analysis);
      }

      if (progressData.type === 'complete') {
        setTimeout(() => {
          setProcessing(false);
          setProgress(0);
          setProgressMessage('');
          setShowProgressDetails(false);
        }, 2000);
      }

      if (progressData.type === 'error') {
        setProcessing(false);
        setProgress(0);
        setProgressMessage('');
        setShowProgressDetails(false);
      }
    });

    // 设置拆分进度监听
    window.electronAPI.onSplitProgress((progressData) => {
      setSplitProgress(progressData.progress || 0);
      setSplitMessage(progressData.message || '');

      if (progressData.type === 'split-complete') {
        setTimeout(() => {
          setSplitting(false);
          setSplitProgress(0);
          setSplitMessage('');
          setShowSplitProgress(false);
          setMessage(`文件拆分完成！生成了 ${progressData.result?.sheets?.[0]?.totalChunks || 0} 个文件`);
        }, 2000);
      }

      if (progressData.type === 'split-error') {
        setSplitting(false);
        setSplitProgress(0);
        setSplitMessage('');
        setShowSplitProgress(false);
      }
    });

    // 组件卸载时清理监听
    return () => {
      window.electronAPI.removeExportProgressListeners();
      window.electronAPI.removeSplitProgressListeners();
    };
  }, []);
  const getCurrentCountryInfo = () => {
    return countries.find(country => country.value === selectedCountry);
  };

  // 步骤配置
  const steps = [
    { title: '选择国家', description: '选择对应的国家标准' },
    { title: '输入姓名', description: '输入处理人员姓名' },
    { title: '上传文件', description: '选择Excel或CSV文件' },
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
    // 清除诊断数据
    setDiagnosisData(null);
    setShowDiagnosis(false);
  };
  
  // 新增：诊断Excel文件
  const handleDiagnoseFile = async () => {
    if (!selectedFile) {
      setMessage('请先选择Excel文件');
      return;
    }

    setDiagnosing(true);
    setMessage('');

    try {
      const result = await window.electronAPI.diagnoseExcelFile({
        filePath: selectedFile
      });

      if (result.success) {
        setDiagnosisData(result);
        setShowDiagnosis(true);

        if (!result.hasData) {
          setMessage('警告：文件中没有检测到有效数据，请检查文件内容');
        } else {
          setMessage(`诊断完成：发现 ${result.totalDataRows} 行数据`);
        }
      } else {
        setMessage(`诊断失败：${result.error}`);
        setDiagnosisData(result);
        setShowDiagnosis(true);
      }
    } catch (error) {
      setMessage('诊断出错：' + error.message);
    } finally {
      setDiagnosing(false);
    }
  };

  // 新增：拆分Excel文件
  const handleSplitFile = async () => {
    if (!selectedFile) {
      setMessage('请先选择Excel文件');
      return;
    }

    setSplitting(true);
    setSplitProgress(0);
    setSplitMessage('准备拆分...');
    setShowSplitProgress(true);
    setMessage('');

    try {
      const result = await window.electronAPI.splitExcelFile({
        filePath: selectedFile,
        maxRowsPerFile: 50000,
        includeHeader: true
      });

      if (result.success) {
        const totalChunks = result.result?.sheets?.reduce((sum, sheet) => sum + (sheet.totalChunks || 0), 0) || 0;
        setMessage(`文件拆分成功！生成了 ${totalChunks} 个文件，保存在原文件所在目录`);
      } else {
        setMessage(`拆分失败：${result.error}`);
        setSplitting(false);
        setSplitProgress(0);
        setSplitMessage('');
        setShowSplitProgress(false);
      }
    } catch (error) {
      setMessage('拆分出错：' + error.message);
      setSplitting(false);
      setSplitProgress(0);
      setSplitMessage('');
      setShowSplitProgress(false);
    }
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
      setMessage('请先上传Excel或CSV文件');
      return;
    }

    setProcessing(true);
    setProgress(0);
    setProgressMessage('准备处理...');
    setShowProgressDetails(true);
    setFileAnalysis(null);
    setMessage('');
    
    try {
      // 调用Electron导出功能
      const result = await window.electronAPI.exportStandardizedExcel({
        country: selectedCountry,
        userName: userName.trim(),
        filePath: selectedFile
      });
      
      if (result.success) {
        let message = `文件已成功导出到: ${result.exportPath}`;
        
        // 添加删除统计信息
        if (result.deletionStats && result.deletionStats.totalDeletedRows > 0) {
          message += `\n\n🗑️ ${result.deletionStats.summary}`;
        }
        
        setMessage(message);
        if (result.analysis) {
          setFileAnalysis(result.analysis);
        }
      } else {
        setMessage('导出失败: ' + result.error);
        setProcessing(false);
        setProgress(0);
        setProgressMessage('');
        setShowProgressDetails(false);
      }
    } catch (err) {
      setMessage('导出失败: ' + err.message);
      setProcessing(false);
      setProgress(0);
      setProgressMessage('');
      setShowProgressDetails(false);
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
                <h3 className="text-lg font-semibold text-gray-900">上传Excel或CSV文件</h3>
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
                  style={{ marginLeft: '0' }}
                >
                  选择Excel或CSV文件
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
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={handleDiagnoseFile}
                          disabled={diagnosing}
                          className="flex-shrink-0 px-2 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded text-xs font-medium transition-colors disabled:opacity-50"
                          title="诊断文件内容"
                        >
                          {diagnosing ? '诊断中...' : '诊断'}
                        </button>
                        <button
                          onClick={handleSplitFile}
                          disabled={splitting}
                          className="flex-shrink-0 px-2 py-1 bg-purple-100 hover:bg-purple-200 text-purple-700 rounded text-xs font-medium transition-colors disabled:opacity-50"
                          title="拆分大文件"
                        >
                          {splitting ? '拆分中...' : '拆分'}
                        </button>
                        <button
                          onClick={handleFileRemove}
                          className="flex-shrink-0 p-1 hover:bg-green-100 rounded-full transition-colors"
                          title="清除文件"
                        >
                          <svg className="w-4 h-4 text-green-600 hover:text-green-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 border-2 border-dashed border-gray-200 rounded-lg h-full flex items-center justify-center">
                      <p className="text-sm text-gray-400">选择文件后将显示文件信息</p>
                    </div>
                  )}
                </div>
                {/* 诊断结果显示 */}
                {showDiagnosis && diagnosisData && (
                  <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-sm font-medium text-gray-900">文件诊断结果</h4>
                      <button
                        onClick={() => setShowDiagnosis(false)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                    
                    {diagnosisData.success ? (
                      <div className="space-y-3">
                        {/* 文件基本信息 */}
                        <div className="text-xs">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="font-medium text-gray-600">文件大小:</span>
                              <span className="ml-1 text-gray-800">{diagnosisData.fileInfo.sizeInMB} MB</span>
                            </div>
                            <div>
                              <span className="font-medium text-gray-600">工作表数:</span>
                              <span className="ml-1 text-gray-800">{diagnosisData.workbook.sheetCount} 个</span>
                            </div>
                            <div>
                              <span className="font-medium text-gray-600">数据行数:</span>
                              <span className="ml-1 text-gray-800">{diagnosisData.totalDataRows} 行</span>
                            </div>
                            <div>
                              <span className="font-medium text-gray-600">数据状态:</span>
                              <span className={`ml-1 font-medium ${
                                diagnosisData.hasData ? 'text-green-600' : 'text-red-600'
                              }`}>
                                {diagnosisData.hasData ? '有数据' : '无数据'}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        {/* 工作表详情 */}
                        {diagnosisData.sheets.length > 0 && (
                          <div>
                            <p className="text-xs font-medium text-gray-600 mb-2">工作表详情:</p>
                            <div className="space-y-2 max-h-32 overflow-y-auto">
                              {diagnosisData.sheets.map((sheet, index) => (
                                <div key={index} className="text-xs p-2 bg-white rounded border">
                                  <div className="flex items-center justify-between">
                                    <span className="font-medium text-gray-800">{sheet.name}</span>
                                    <span className={`text-xs px-2 py-0.5 rounded ${
                                      sheet.accessible ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                    }`}>
                                      {sheet.accessible ? '可访问' : '不可访问'}
                                    </span>
                                  </div>
                                  {sheet.accessible && (
                                    <div className="mt-1 text-gray-600">
                                      <span>数据行: {sheet.nonEmptyRows || 0}</span>
                                      <span className="ml-3">列数: {sheet.totalCols || 0}</span>
                                      {sheet.headers && sheet.headers.length > 0 && (
                                        <div className="mt-1">
                                          <span className="font-medium">列标题: </span>
                                          <span className="text-gray-500">
                                            {sheet.headers.slice(0, 3).join(', ')}
                                            {sheet.headers.length > 3 && '...'}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                  {sheet.error && (
                                    <p className="mt-1 text-red-600">{sheet.error}</p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-red-600 text-sm">
                        <p className="font-medium">诊断失败:</p>
                        <p>{diagnosisData.error}</p>
                        {diagnosisData.fileInfo && (
                          <div className="mt-2 text-xs text-gray-600">
                            <p>文件路径: {diagnosisData.fileInfo.path}</p>
                            <p>文件存在: {diagnosisData.fileInfo.exists ? '是' : '否'}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 拆分进度显示 */}
                {showSplitProgress && (
                  <div className="mt-4 p-4 bg-purple-50 border border-purple-200 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-purple-900">拆分进度</span>
                      <span className="text-sm font-bold text-purple-700">{splitProgress}%</span>
                    </div>
                    <div className="w-full bg-purple-200 rounded-full h-2.5 mb-2">
                      <div
                        className="bg-purple-600 h-2.5 rounded-full transition-all duration-300 ease-out"
                        style={{ width: `${splitProgress}%` }}
                      ></div>
                    </div>
                    {splitMessage && (
                      <p className="text-xs text-purple-800">{splitMessage}</p>
                    )}
                  </div>
                )}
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
              
              {/* 进度显示 */}
              {showProgressDetails && (
                <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-blue-900">处理进度</span>
                    <span className="text-sm font-bold text-blue-700">{progress}%</span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-2.5 mb-2">
                    <div 
                      className="bg-blue-600 h-2.5 rounded-full transition-all duration-300 ease-out" 
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                  {progressMessage && (
                    <p className="text-xs text-blue-800">{progressMessage}</p>
                  )}
                  
                  {/* 文件分析信息 */}
                  {fileAnalysis && (
                    <div className="mt-3 pt-3 border-t border-blue-300">
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="font-medium text-blue-900">工作表:</span>
                          <span className="ml-1 text-blue-700">{fileAnalysis.totalSheets} 个</span>
                        </div>
                        <div>
                          <span className="font-medium text-blue-900">数据行:</span>
                          <span className="ml-1 text-blue-700">{fileAnalysis.totalRows.toLocaleString()} 行</span>
                        </div>
                        <div>
                          <span className="font-medium text-blue-900">内存使用:</span>
                          <span className="ml-1 text-blue-700">{fileAnalysis.estimatedMemoryUsage} MB</span>
                        </div>
                        <div>
                          <span className="font-medium text-blue-900">预计时间:</span>
                          <span className="ml-1 text-blue-700">{fileAnalysis.processingTime} 秒</span>
                        </div>
                      </div>
                      {fileAnalysis.largestSheet.rows > 0 && (
                        <div className="mt-2">
                          <span className="text-xs font-medium text-blue-900">最大表:</span>
                          <span className="ml-1 text-xs text-blue-700">
                            {fileAnalysis.largestSheet.name} ({fileAnalysis.largestSheet.rows.toLocaleString()} 行)
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              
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
                style={{ marginLeft: '0' }}
              >
                {
                  processing 
                    ? (
                        showProgressDetails 
                          ? `处理中... ${progress}%` 
                          : '处理中...' 
                      )
                    : '导出标准化文件'
                }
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
                    <strong className="text-gray-900">上传Excel或CSV文件</strong>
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
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                  <span>CSV文件 (.csv)</span>
                </div>
                <div className="flex items-center">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                  <span>最大文件大小: 500MB</span>
                </div>
                <div className="flex items-center">
                  <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
                  <span>大数据支持: 自动分批处理</span>
                </div>
                <div className="flex items-center">
                  <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                  <span>进度显示: 实时反馈</span>
                </div>
              </div>
            </Card>
            
            {/* 性能信息 */}
            <Card className="card-hover">
              <div className="flex items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">性能信息</h3>
              </div>
              <div className="space-y-3 text-sm text-gray-600">
                <div>
                  <div className="font-medium text-gray-900">小文件 (&lt;1000行)</div>
                  <div className="text-xs text-gray-500">即时处理，无明显延迟</div>
                </div>
                <div>
                  <div className="font-medium text-gray-900">中文件 (1K-50K行)</div>
                  <div className="text-xs text-gray-500">数秒内完成，显示进度</div>
                </div>
                <div>
                  <div className="font-medium text-gray-900">大文件 (&gt;50K行)</div>
                  <div className="text-xs text-gray-500">分批处理，实时反馈</div>
                </div>
                <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
                  <div className="text-xs text-yellow-800">
                    <strong>提示:</strong> 超大文件处理时请保持耐心，系统会自动优化性能并显示详细进度。
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
