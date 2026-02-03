// frontend/src/App.jsx
import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import axios from 'axios';

function App() {
  const [files, setFiles] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState('');
  const [selectedModel, setSelectedModel] = useState('deepseek');

  const onDrop = useCallback((acceptedFiles) => {
    const pdfFiles = acceptedFiles.filter(file => file.type === 'application/pdf');
    if (pdfFiles.length > 0) {
        setFiles(pdfFiles);
        setResults([]);
        setError(null);
        setProgress('');
    } else {
        setError("กรุณาอัปโหลดไฟล์ PDF เท่านั้น");
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
      onDrop,
      accept: { 'application/pdf': ['.pdf'] },
      multiple: true
  });

  const removeFile = (indexToRemove) => {
    setFiles(files.filter((_, index) => index !== indexToRemove));
    if (files.length === 1) {
      setResults([]);
      setError(null);
      setProgress('');
    }
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setLoading(true);
    setError(null);
    setProgress(`กำลังประมวลผล ${files.length} ไฟล์...`);
    
    try {
      let allResults = [];

      if (selectedModel === 'deepseek') {
        // DeepSeek API - ใช้ environment variable
        const DEEPSEEK_API_URL = import.meta.env.VITE_DEEPSEEK_API_URL || "https://counteractive-arrogatingly-angeline.ngrok-free.dev/predict";
        
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          setProgress(`กำลังประมวลผล ${i + 1}/${files.length}: ${file.name}...`);
          
          try {
            const formData = new FormData();
            formData.append("file", file); // ใช้ "file" ตามที่ DeepSeek API ต้องการ
            
            console.log(`🔄 กำลังส่งข้อมูลไปให้ DeepSeek คิด...`);
            
            const response = await axios.post(DEEPSEEK_API_URL, formData, {
              headers: {
                "Content-Type": "multipart/form-data",
                "ngrok-skip-browser-warning": "true", // สำคัญสำหรับ Ngrok ฟรี
              },
            });

            console.log(`✅ ผลลัพธ์:`, response.data);
            
            allResults.push({
              filename: response.data.filename || file.name,
              category: response.data.category || 'Unknown',
              previewText: response.data.preview_text || '',
              success: true
            });

          } catch (fileError) {
            console.error(`❌ เกิดข้อผิดพลาด:`, fileError);
            allResults.push({
              filename: file.name,
              category: 'Error',
              error: fileError.response?.data?.detail || fileError.message || 'เกิดข้อผิดพลาด',
              success: false
            });
          }
        }
        
        setResults(allResults);
        setProgress(`ประมวลผลเสร็จสิ้น ${allResults.length} ไฟล์`);
        
      } else {
        // Grok API (Backend server) - ใช้ environment variable
        const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
        
        const formData = new FormData();
        files.forEach(file => {
          formData.append('pdfFiles', file);
        });
        formData.append('model', selectedModel);

        const response = await axios.post(`${BACKEND_URL}/api/classify`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setResults(response.data.results);
        setProgress(`ประมวลผลเสร็จสิ้น ${response.data.total} ไฟล์`);
      }
      
    } catch (err) {
      console.error('Full error:', err);
      console.error('Response:', err.response);
      setError(err.response?.data?.error || err.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อกับเซิร์ฟเวอร์');
      setProgress('');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      'Web-application': 'bg-blue-100 text-blue-800 border-blue-300',
      'Mobile-application': 'bg-green-100 text-green-800 border-green-300',
      'Digital Image Processing': 'bg-purple-100 text-purple-800 border-purple-300',
      'Hardware/IoT & Network': 'bg-orange-100 text-orange-800 border-orange-300',
      'Other': 'bg-gray-100 text-gray-800 border-gray-300',
      'Error': 'bg-red-100 text-red-800 border-red-300'
    };
    return colors[category] || colors['Other'];
  };

  return (
    <div className="min-h-screen bg-radial-gradient flex items-center justify-center py-8 px-4">
      
      <div className="max-w-2xl w-full">
        {/* Header Section */}
        <div className="bg-white shadow-xl rounded-2xl p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-1 text-center">
             Document Classifier AI
          </h1>
          <p className="text-sm text-gray-500 mb-4 text-center">
            ระบบจำแนกประเภทโครงงานจบด้วย AI
          </p>
          
          {/* AI Model Selector */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
               เลือก AI Model
            </label>
            <select 
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
            >
              <option value="deepseek">DeepSeek R1</option>
              <option value="Nvidia-AI">Nvidia:Nemotron 3 Nano 30B A3B</option>
            </select>
          </div>
          
          {/* Dropzone */}
          <div 
            {...getRootProps()} 
            className={`
              border-2 border-dashed rounded-xl p-6 cursor-pointer transition-all duration-300 ease-in-out
              ${isDragActive 
                ? 'border-blue-500 bg-blue-50 scale-105' 
                : 'border-gray-300 bg-gray-50 hover:border-blue-400 hover:bg-gray-100'}
            `}
          >
            <input {...getInputProps()} />
            
            <div className="flex flex-col items-center space-y-3">
              <svg className={`w-10 h-10 ${isDragActive ? 'text-blue-500' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
              </svg>
              
              {isDragActive ? (
                <p className="text-sm text-blue-600 font-medium">ปล่อยไฟล์เพื่ออัปโหลดได้เลย!</p>
              ) : (
                <div className="text-gray-600 text-center">
                  <p className="text-sm font-medium">ลากไฟล์ PDF หลายไฟล์มาวางที่นี่</p>
                  <p className="text-xs text-gray-400 mt-1">หรือคลิกเพื่อเลือกไฟล์จากเครื่อง</p>
                </div>
              )}
            </div>
          </div>

          {/* รายการไฟล์ที่เลือก */}
          {files.length > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-600">เลือกไฟล์แล้ว {files.length} ไฟล์:</p>
                <button
                  onClick={() => {
                    setFiles([]);
                    setResults([]);
                    setError(null);
                    setProgress('');
                  }}
                  className="text-xs text-red-500 hover:text-red-700 hover:underline transition-colors"
                >
                  ล้างทั้งหมด
                </button>
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {files.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-blue-50 rounded-lg border border-blue-100 group hover:bg-blue-100 transition-colors">
                    <div className="flex items-center flex-1 min-w-0">
                      <svg className="w-5 h-5 text-blue-500 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd"></path>
                      </svg>
                      <span className="text-blue-800 font-medium text-sm truncate">{file.name}</span>
                    </div>
                    <button
                      onClick={() => removeFile(index)}
                      className="ml-2 flex-shrink-0 w-5 h-5 flex items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100"
                      title="ลบไฟล์นี้"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mt-3 p-2.5 bg-red-50 text-red-600 text-xs rounded-lg border border-red-100">
              🚨 {error}
            </div>
          )}

          {/* Progress Message */}
          {progress && (
            <div className="mt-3 p-2.5 bg-blue-50 text-blue-700 text-xs rounded-lg border border-blue-100">
              ⏳ {progress}
            </div>
          )}

          {/* Submit Button */}
          <button 
            onClick={handleUpload} 
            disabled={files.length === 0 || loading} 
            className={`
              mt-4 w-full py-2.5 px-5 rounded-lg font-semibold text-sm text-white shadow-md transition-all duration-200
              ${(files.length === 0 || loading) 
                ? 'bg-gray-300 cursor-not-allowed' 
                : 'bg-blue-600 hover:bg-blue-700 hover:shadow-lg transform hover:-translate-y-0.5'}
            `}
          >
            {loading ? (
              <span className="flex items-center justify-center space-x-2">
                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>กำลังวิเคราะห์ด้วย AI...</span>
              </span>
            ) : `เริ่มวิเคราะห์ ${files.length} เอกสาร`}
          </button>
        </div>

        {/* Results Section */}
        {results.length > 0 && (
          <div className="grid grid-cols-1 gap-3">
            {results.map((result, index) => (
              <div 
                key={index} 
                className={`p-4 rounded-lg shadow-md border-2 ${getCategoryColor(result.category)} transition-all duration-300 hover:scale-105 hover:shadow-lg`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="font-bold text-base mb-1 wrap-break-word">{result.filename}</h3>
                  </div>
                  {result.success ? (
                    <svg className="w-5 h-5 text-green-600 flex-shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                  ) : (
                    <svg className="w-5 h-5 text-red-600 flex-shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                  )}
                </div>

                <div className="space-y-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide mb-0.5">หมวดหมู่</p>
                    <p className="text-xl font-bold">{result.category}</p>
                  </div>

                  {result.pagesProcessed && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide mb-0.5">หน้าที่ประมวลผล</p>
                      <p className="text-xs">หน้า {result.pagesProcessed.join(', ')}</p>
                    </div>
                  )}

                  {result.error && (
                    <div className="mt-2">
                      <p className="text-xs font-semibold uppercase tracking-wide mb-0.5">ข้อผิดพลาด</p>
                      <p className="text-xs">{result.error}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
