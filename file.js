import React, { useState } from 'react';
import { Printer, ChevronDown, ChevronUp } from 'lucide-react';

const CodeSnippet = ({ number, title, language, code, description, expanded, onToggle }) => {
  return (
    <div className="mb-6 border border-gray-300 break-inside-avoid" style={{ pageBreakInside: 'avoid' }}>
      <div 
        className="bg-gray-800 text-white px-4 py-3 flex justify-between items-center cursor-pointer print:cursor-default"
        onClick={onToggle}
      >
        <div className="flex-1">
          <h3 className="font-bold text-base">
            {number}. {title}
          </h3>
          {description && <p className="text-sm text-gray-300 mt-1">{description}</p>}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs bg-gray-700 px-2 py-1 rounded">{language}</span>
          <span className="print:hidden">
            {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </span>
        </div>
      </div>
      
      {expanded && (
        <div className="relative bg-white">
          <pre className="bg-gray-50 p-4 overflow-x-auto text-xs border-t border-gray-200 font-mono leading-relaxed">
            <code className="text-gray-900">{code}</code>
          </pre>
        </div>
      )}
    </div>
  );
};

const AppendixDocument = () => {
  const [expandedSections, setExpandedSections] = useState({});
  const [expandAll, setExpandAll] = useState(true);

  React.useEffect(() => {
    const initialState = {};
    snippets.forEach((_, index) => {
      initialState[index] = true;
    });
    setExpandedSections(initialState);
  }, []);

  const toggleSection = (index) => {
    setExpandedSections(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const toggleAllSections = () => {
    const newState = {};
    const newExpandAll = !expandAll;
    snippets.forEach((_, index) => {
      newState[index] = newExpandAll;
    });
    setExpandedSections(newState);
    setExpandAll(newExpandAll);
  };

  const handlePrint = () => {
    const allExpanded = {};
    snippets.forEach((_, index) => {
      allExpanded[index] = true;
    });
    setExpandedSections(allExpanded);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const snippets = [
    {
      title: "Configuration & Constants",
      language: "JavaScript",
      description: "Core configuration settings for the ChildTrack system",
      code: `const CONFIG = {
  API_URL: "https://childtrack-backend.onrender.com/api/attendance/",
  PUBLIC_API_URL: "https://childtrack-backend.onrender.com/api/public/attendance/",
  GUARDIAN_API_URL: "https://childtrack-backend.onrender.com/api/guardian/",
  SCAN_PHOTO_API_URL: "https://childtrack-backend.onrender.com/api/scan-photos/",
  REPORTS_API_URL: "https://childtrack-backend.onrender.com/api/reports/sf2/",
  ESP32_IP: localStorage.getItem("esp32_ip") || "http://172.20.10.2",
  PHOTO_COOLDOWN: 10000,
  SMS_TIMEOUT: 15000,
  SCAN_BUFFER_TIMEOUT: 150,
  ANIMATION_DURATION: 400
};`
    },
    {
      title: "Global State Management",
      language: "JavaScript",
      description: "Application state object containing all runtime data",
      code: `const AppState = {
  token: localStorage.getItem("authToken"),
  scannerEnabled: false,
  scanBuffer: '',
  scanTimeout: null,
  cameraStreams: { guardian: null, scan: null },
  scanVideoElement: null,
  scanCanvas: null,
  cameraReady: false,
  guardianCapturedPhoto: null,
  counters: { dropOff: 0, pickUp: 0, late: 0, absent: 0 },
  attendanceData: [],
  masterList: JSON.parse(localStorage.getItem("masterList")) || [],
  offlineQueue: JSON.parse(localStorage.getItem('offlineAttendanceQueue')) || [],
  lastPhotoTimes: {},
  isOnline: navigator.onLine,
  classStartTime: localStorage.getItem("classStartTime") || "07:30",
  currentEditRow: null,
  uploadedTemplateFile: null
};`
    },
    {
      title: "Date & Time Utilities",
      language: "JavaScript",
      description: "Functions for date/time formatting in Philippine timezone",
      code: `function getTodayDate() {
  const now = new Date();
  const phTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
  const year = phTime.getFullYear();
  const month = String(phTime.getMonth() + 1).padStart(2, '0');
  const day = String(phTime.getDate()).padStart(2, '0');
  return \`\${year}-\${month}-\${day}\`;
}

function nowTimestamp() {
  const now = new Date();
  const date = now.toISOString().split("T")[0];
  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return \`\${date} \${String(hours).padStart(2, "0")}:\${minutes}:\${seconds} \${ampm}\`;
}

function isLateArrival() {
  const now = new Date();
  const phTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
  const currentMinutes = phTime.getHours() * 60 + phTime.getMinutes();
  const [startHours, startMinutes] = AppState.classStartTime.split(':').map(Number);
  const classStartMinutes = startHours * 60 + startMinutes;
  const diffMinutes = currentMinutes - classStartMinutes;
  return diffMinutes >= 30;
}`
    },
    {
      title: "IndexedDB Offline Photo Storage",
      language: "JavaScript",
      description: "Database initialization and management for offline photo storage",
      code: `async function openIndexedDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('ChildTrackDB', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('photos')) {
        const objectStore = db.createObjectStore('photos', { 
          keyPath: 'id', 
          autoIncrement: true 
        });
        objectStore.createIndex('synced', 'synced', { unique: false });
        objectStore.createIndex('studentName', 'studentName', { unique: false });
      }
    };
  });
}

async function savePhotoOffline(studentName, photoBase64, status) {
  try {
    const db = await openIndexedDB();
    const transaction = db.transaction(['photos'], 'readwrite');
    const store = transaction.objectStore('photos');
    await store.add({
      studentName,
      photoBase64,
      status,
      timestamp: new Date().toISOString(),
      synced: false
    });
    console.log('📦 Photo saved offline for', studentName);
    showAlert('📦 Photo saved offline - will sync when online', 'info');
  } catch (error) {
    console.error('❌ Error saving photo offline:', error);
  }
}`
    },
    {
      title: "Photo Capture Notification",
      language: "JavaScript",
      description: "7-second countdown modal before photo capture",
      code: `async function showPhotoCaptureNotification(studentName) {
  return new Promise((resolve) => {
    const modal = new bootstrap.Modal(document.getElementById('photoCaptureModal'));
    const studentNameDisplay = document.getElementById('studentNameDisplay');
    const countdownDisplay = document.getElementById('photoCountdown');
    
    if (studentNameDisplay) {
      studentNameDisplay.textContent = studentName;
    }
    modal.show();
    
    let countdown = 7;
    if (countdownDisplay) {
      countdownDisplay.textContent = countdown;
    }
    
    const countdownInterval = setInterval(() => {
      countdown--;
      if (countdown > 0) {
        if (countdownDisplay) {
          countdownDisplay.textContent = countdown;
        }
      } else {
        clearInterval(countdownInterval);
        if (countdownDisplay) {
          countdownDisplay.innerHTML = '<span style="color: #28a745;">📸 Smile!</span>';
        }
        setTimeout(() => {
          modal.hide();
          resolve();
        }, 800);
      }
    }, 1000);
  });
}`
    },
    {
      title: "Camera Initialization",
      language: "JavaScript",
      description: "Initialize scan camera for automatic photo capture",
      code: `async function initScanCamera() {
  try {
    console.log('📷 Initializing scan camera...');
    AppState.scanCanvas = document.createElement('canvas');
    AppState.scanCanvas.width = 640;
    AppState.scanCanvas.height = 480;
    
    AppState.cameraStreams.scan = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: 'user'
      }
    });
    
    AppState.scanVideoElement = document.createElement('video');
    AppState.scanVideoElement.srcObject = AppState.cameraStreams.scan;
    AppState.scanVideoElement.style.display = 'none';
    AppState.scanVideoElement.style.position = 'absolute';
    AppState.scanVideoElement.style.left = '-9999px';
    AppState.scanVideoElement.autoplay = true;
    AppState.scanVideoElement.playsInline = true;
    AppState.scanVideoElement.muted = true;
    document.body.appendChild(AppState.scanVideoElement);
    
    await new Promise((resolve) => {
      AppState.scanVideoElement.onloadedmetadata = () => {
        AppState.scanVideoElement.play().then(() => {
          AppState.cameraReady = true;
          console.log('✅ Scan camera ready');
          resolve();
        });
      };
    });
  } catch (error) {
    console.warn('⚠️ Could not initialize scan camera:', error);
    AppState.cameraReady = false;
  }
}`
    },
    {
      title: "Photo Capture Function",
      language: "JavaScript",
      description: "Capture photo from scan camera with cooldown protection",
      code: `async function captureScanPhoto(studentName) {
  const now = Date.now();
  const lastPhotoTime = AppState.lastPhotoTimes[studentName] || 0;
  
  if (now - lastPhotoTime < CONFIG.PHOTO_COOLDOWN) {
    console.log(\`⏱️ Photo cooldown active for \${studentName}, skipping capture\`);
    return null;
  }
  
  if (!AppState.cameraReady || !AppState.scanVideoElement || !AppState.scanCanvas) {
    console.warn('⚠️ Scan camera not ready');
    return null;
  }
  
  if (AppState.scanVideoElement.readyState < 2) {
    console.warn('⚠️ Video not ready (readyState:', AppState.scanVideoElement.readyState, ')');
    return null;
  }
  
  try {
    const ctx = AppState.scanCanvas.getContext('2d');
    ctx.drawImage(AppState.scanVideoElement, 0, 0, AppState.scanCanvas.width, AppState.scanCanvas.height);
    const photoBase64 = AppState.scanCanvas.toDataURL('image/jpeg', 0.8).split(',')[1];
    
    AppState.lastPhotoTimes[studentName] = now;
    console.log(\`📸 Photo captured for \${studentName}\`);
    showAlert('📸 Photo captured!', 'success');
    
    return photoBase64;
  } catch (error) {
    console.error('❌ Error capturing scan photo:', error);
    return null;
  }
}`
    },
    {
      title: "Photo Upload to Backend",
      language: "JavaScript",
      description: "Upload captured photo to server with authentication",
      code: `async function uploadScanPhoto(photoBase64, studentName, status) {
  if (!photoBase64) {
    console.log('⚠️ No photo to upload');
    return;
  }
  
  try {
    let base64Data = photoBase64;
    if (photoBase64.includes(',')) {
      base64Data = photoBase64.split(',')[1];
    }
    
    if (!base64Data || base64Data.length < 100) {
      console.error('❌ Invalid base64 data - too short');
      return;
    }
    
    const payload = {
      student_name: studentName,
      status: status,
      photo_base64: base64Data
    };
    
    console.log(\`📤 Uploading photo for \${studentName} (\${status})...\`);
    
    const response = await fetch(CONFIG.SCAN_PHOTO_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': AppState.token ? \`Token \${AppState.token}\` : '',
      },
      body: JSON.stringify(payload)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ Scan photo uploaded successfully:', result);
      return true;
    } else {
      const errorText = await response.text();
      console.warn(\`⚠️ Failed to upload scan photo: \${response.status}\`);
      return false;
    }
  } catch (error) {
    console.error('❌ Network error uploading scan photo:', error.message);
    return false;
  }
}`
    },
    {
      title: "QR Code Scan Handler",
      language: "JavaScript",
      description: "Main function to process scanned QR codes with photo capture",
      code: `async function handleScanResult(scannedData) {
  console.log("Scanner data:", scannedData);
  let payload;
  try {
    payload = JSON.parse(scannedData);
  } catch (err) {
    showAlert("❌ Invalid QR code format (not JSON)", "danger");
    return;
  }
  
  const lrn = payload.lrn?.trim() || "—";
  const student = payload.student?.trim() || "Unknown Student";
  const gender = payload.gender?.trim() || "";
  const guardian = payload.name?.trim() || "—";
  const role = payload.role?.trim() || "Guardian";
  
  const modeToggle = document.getElementById("modeToggle");
  let mode = modeToggle && modeToggle.checked ? "Drop-off" : "Pick-up";
  
  if (mode === "Drop-off" && isLateArrival()) {
    mode = "Late";
    showAlert(\`⏰ \${student} marked as LATE\`, "warning");
  }
  
  const attendancePayload = {
    student_name: student,
    qr_data: scannedData,
    status: mode,
    session: new Date().getHours() < 12 ? 'AM' : 'PM',
    date: getTodayDate(),
    timestamp: new Date().toISOString(),
    guardian_name: guardian,
    by_whom: guardian ? \`\${role}: \${guardian}\` : "",
    student_lrn: lrn,
    gender: gender
  };
  
  if (AppState.isOnline) {
    const submitResult = await submitAttendance(student, scannedData, mode);
    
    if (submitResult && submitResult.already_exists) {
      showAlert(\`⚠️ \${mode} already recorded for \${student} today\`, "warning");
      await showPhotoCaptureNotification(student);
      const photoBase64 = await captureScanPhoto(student);
      
      if (photoBase64) {
        if (AppState.isOnline) {
          const uploadSuccess = await uploadScanPhoto(photoBase64, student, mode);
          if (!uploadSuccess) {
            await savePhotoOffline(student, photoBase64, mode);
          }
        } else {
          await savePhotoOffline(student, photoBase64, mode);
        }
      }
      return;
    }
    
    if (!submitResult) return;
    
    addOrUpdateRow(lrn, student, gender, \`\${role}: \${guardian}\`, mode, nowTimestamp());
    
    await showPhotoCaptureNotification(student);
    const photoBase64 = await captureScanPhoto(student);
    
    if (photoBase64) {
      if (AppState.isOnline) {
        const uploadSuccess = await uploadScanPhoto(photoBase64, student, mode);
        if (!uploadSuccess) {
          await savePhotoOffline(student, photoBase64, mode);
        }
      } else {
        await savePhotoOffline(student, photoBase64, mode);
      }
    }
  } else {
    saveToOfflineQueue(attendancePayload);
    addOrUpdateRow(lrn, student, gender, \`\${role}: \${guardian}\`, mode, nowTimestamp());
    showAlert(\`📦 \${mode} saved locally (offline)\`, 'warning');
  }
}`
    },
    {
      title: "Offline Photo Sync",
      language: "JavaScript",
      description: "Sync offline photos when connection is restored",
      code: `async function syncOfflinePhotos() {
  try {
    const db = await openIndexedDB();
    const transaction = db.transaction(['photos'], 'readwrite');
    const store = transaction.objectStore('photos');
    const index = store.index('synced');
    const request = index.getAll(false);
    
    request.onsuccess = async () => {
      const unsyncedPhotos = request.result;
      if (unsyncedPhotos.length === 0) {
        console.log('✅ No offline photos to sync');
        return;
      }
      
      console.log(\`📤 Syncing \${unsyncedPhotos.length} offline photo(s)...\`);
      let syncedCount = 0;
      
      for (const photo of unsyncedPhotos) {
        const uploadSuccess = await uploadScanPhoto(
          photo.photoBase64, 
          photo.studentName, 
          photo.status
        );
        
        if (uploadSuccess) {
          photo.synced = true;
          await store.put(photo);
          syncedCount++;
          console.log(\`✅ Synced photo for \${photo.studentName}\`);
        }
      }
      
      if (syncedCount > 0) {
        showAlert(\`✅ Synced \${syncedCount} offline photo(s)\`, 'success');
      }
    };
    
    request.onerror = () => {
      console.error('❌ Error fetching unsynced photos:', request.error);
    };
  } catch (error) {
    console.error('❌ Error syncing offline photos:', error);
  }
}`
    },
    {
      title: "SMS Notification System",
      language: "JavaScript",
      description: "Send SMS notifications via ESP32 module",
      code: `async function sendSMSNotifications(phoneNumbers, studentName, parentName, status) {
  try {
    if (!phoneNumbers || !Array.isArray(phoneNumbers)) {
      console.log("📱 No phone numbers provided");
      return;
    }
    
    const validNumbers = phoneNumbers
      .filter(num => num && typeof num === 'string')
      .map(num => num.trim())
      .filter(num => /^[0-9+-\\s()]+$/.test(num) && num.replace(/\\D/g, '').length >= 10);
    
    if (validNumbers.length === 0) {
      console.log("📱 No valid phone numbers found");
      return;
    }
    
    const now = new Date();
    const phTime = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
    const hour = phTime.getHours();
    
    let greeting = "Good day";
    let action = "";
    
    if (status === "Drop-off") {
      greeting = hour < 12 ? "Good morning" : "Good day";
      action = \`has been dropped off by \${parentName}\`;
    } else if (status === "Late") {
      greeting = hour < 12 ? "Good morning" : "Good day";
      action = \`arrived late and was dropped off by \${parentName}\`;
    } else if (status === "Pick-up") {
      greeting = hour < 18 ? "Good afternoon" : "Good evening";
      action = \`has been picked up by \${parentName}\`;
    }
    
    const message = \`\${greeting}! \${studentName} \${action}.\`;
    
    const payload = {
      phone_numbers: validNumbers,
      student_name: studentName,
      parent_name: parentName,
      status: status,
      message: message
    };
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), CONFIG.SMS_TIMEOUT);
    
    const response = await fetch(\`\${CONFIG.ESP32_IP}/send-sms\`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (response.ok) {
      const result = await response.json();
      console.log(\`✅ ESP32 Response:\`, result);
      
      if (result.sent > 0) {
        showAlert(\`📱 SMS sent to \${result.sent}/\${result.total} number(s)\`, "success");
      }
    }
  } catch (error) {
    console.error("⚠️ SMS Error:", error);
  }
}`
    },
    {
      title: "QR Code Scanner Initialization",
      language: "JavaScript",
      description: "Initialize hardware QR scanner (Teklead DT4) with buffer handling",
      code: `function initializeScanner() {
  const scannerInput = document.getElementById("scannerInput");
  if (!scannerInput) return;
  
  scannerInput.addEventListener("input", (e) => {
    if (!AppState.scannerEnabled) return;
    
    const input = e.target.value.trim();
    if (!input) return;
    
    AppState.scanBuffer += input;
    e.target.value = "";
    
    if (AppState.scanTimeout) clearTimeout(AppState.scanTimeout);
    
    AppState.scanTimeout = setTimeout(() => {
      const scannedData = AppState.scanBuffer.trim();
      if (scannedData) {
        try {
          JSON.parse(scannedData);
          handleScanResult(scannedData);
        } catch (error) {
          showAlert('❌ Invalid QR code format', 'danger');
        }
      }
      AppState.scanBuffer = '';
      if (AppState.scannerEnabled && scannerInput) scannerInput.focus();
    }, CONFIG.SCAN_BUFFER_TIMEOUT);
  });
  
  scannerInput.addEventListener("keydown", (e) => {
    if (!AppState.scannerEnabled) return;
    if (e.key === "Enter" || e.keyCode === 13) {
      e.preventDefault();
      if (AppState.scanTimeout) clearTimeout(AppState.scanTimeout);
      
      const scannedData = (AppState.scanBuffer + e.target.value).trim();
      if (scannedData) {
        try {
          JSON.parse(scannedData);
          handleScanResult(scannedData);
        } catch (error) {
          showAlert('❌ Invalid QR code format', 'danger');
        }
      }
      AppState.scanBuffer = '';
      e.target.value = '';
      setTimeout(() => {
        if (AppState.scannerEnabled && scannerInput) scannerInput.focus();
      }, 10);
    }
  });
}`
    },
    {
      title: "QR Image Upload Scanner",
      language: "JavaScript",
      description: "Process QR codes from uploaded images using jsQR library",
      code: `function initializeQRUploadScanner() {
  const qrFileInput = document.getElementById('qrFileInput');
  if (qrFileInput) {
    qrFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      if (!file.type.startsWith('image/')) {
        showAlert('Please upload a valid image file', 'danger');
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => {
        const uploadedQrImage = new Image();
        uploadedQrImage.onload = () => {
          const previewContainer = document.getElementById('qrPreviewContainer');
          const previewImage = document.getElementById('qrPreviewImage');
          const processBtn = document.getElementById('processQrBtn');
          
          if (previewImage) {
            previewImage.src = event.target.result;
          }
          if (previewContainer) {
            previewContainer.style.display = 'block';
          }
          if (processBtn) {
            processBtn.disabled = false;
          }
          
          showAlert('✅ Image loaded - Click "Process QR Code" to scan', 'success');
        };
        uploadedQrImage.src = event.target.result;
      };
      reader.readAsDataURL(file);
    });
  }
  
  const processQrBtn = document.getElementById('processQrBtn');
  if (processQrBtn) {
    processQrBtn.addEventListener('click', () => {
      const previewImage = document.getElementById('qrPreviewImage');
      if (!previewImage || !previewImage.src) {
        showAlert('No image loaded', 'warning');
        return;
      }
      
      const canvas = document.getElementById('qrCanvas');
      const context = canvas.getContext('2d', { willReadFrequently: true });
      const img = new Image();
      
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        context.drawImage(img, 0, 0);
        
        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        
        if (typeof jsQR !== 'undefined') {
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "attemptBoth",
          });
          
          if (code && code.data) {
            handleUploadedQRCodeDetected(code.data);
          } else {
            showAlert('❌ No QR code detected in image. Try a clearer image.', 'danger');
          }
        } else {
          showAlert('❌ QR scanner library not loaded', 'danger');
        }
      };
      img.src = previewImage.src;
    });
  }
}

function handleUploadedQRCodeDetected(qrData) {
  console.log('QR Code detected from upload:', qrData);
  
  const scannedDataEl = document.getElementById('uploadScannedData');
  const scannerResultEl = document.getElementById('uploadScannerResult');
  
  if (scannedDataEl) {
    scannedDataEl.textContent = qrData.substring(0, 50) + (qrData.length > 50 ? '...' : '');
  }
  if (scannerResultEl) {
    scannerResultEl.style.display = 'block';
  }
  
  handleScanResult(qrData);
  
  setTimeout(() => {
    const modal = bootstrap.Modal.getInstance(document.getElementById('qrUploadModal'));
    if (modal) {
      modal.hide();
    }
  }, 2000);
}`
    },
    {
      title: "Scanner Control Functions",
      language: "JavaScript",
      description: "Enable/disable scanner and mode toggle functionality",
      code: `function initializeScannerControls() {
  const enableScannerBtn = document.getElementById("enableScannerBtn");
  const disableScannerBtn = document.getElementById("disableScannerBtn");
  const scannerInput = document.getElementById("scannerInput");
  const scannerStatus = document.getElementById("scannerStatus");
  const modeToggle = document.getElementById("modeToggle");

  if (enableScannerBtn) {
    enableScannerBtn.addEventListener("click", () => {
      AppState.scannerEnabled = true;
      enableScannerBtn.classList.add("d-none");
      if (disableScannerBtn) disableScannerBtn.classList.remove("d-none");
      if (scannerStatus) scannerStatus.style.display = "block";
      if (scannerInput) scannerInput.focus();
      showAlert("📱 Scanner enabled - Ready to scan QR codes", 'success');
    });
  }

  if (disableScannerBtn) {
    disableScannerBtn.addEventListener("click", () => {
      AppState.scannerEnabled = false;
      disableScannerBtn.classList.add("d-none");
      if (enableScannerBtn) enableScannerBtn.classList.remove("d-none");
      if (scannerStatus) scannerStatus.style.display = "none";
      if (AppState.scanTimeout) clearTimeout(AppState.scanTimeout);
      AppState.scanBuffer = '';
      showAlert("⏹️ Scanner disabled", 'info');
    });
  }

  if (modeToggle) {
    modeToggle.addEventListener("change", (e) => {
      const label = document.getElementById("modeToggleLabel");
      if (label) {
        label.textContent = e.target.checked ? "Drop-off" : "Pick-up";
        showAlert(\`Mode switched to \${label.textContent}\`, 'info');
      }
    });
  }

  // Keep scanner input focused
  document.addEventListener("click",() => {
    if (AppState.scannerEnabled && scannerInput) {
      setTimeout(() => scannerInput.focus(), 10);
    }
  });
}`
    },
    {
      title: "Network Event Listeners",
      language: "JavaScript",
      description: "Handle online/offline connection changes",
      code: `window.addEventListener('online', () => {
  AppState.isOnline = true;
  showAlert('✅ Connection restored - Syncing offline data...', 'success');
  syncOfflineData();
  syncOfflinePhotos();
});

window.addEventListener('offline', () => {
  AppState.isOnline = false;
  showAlert('⚠️ No internet - Records will be saved locally', 'warning');
  updateSyncStatus();
});`
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Print Styles */}
      <style>{`
        @media print {
          body { 
            background: white !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          .print\\:hidden { display: none !important; }
          .no-print { display: none !important; }
          .page-break { page-break-before: always; }
          h1, h2, h3 { page-break-after: avoid; }
          pre { page-break-inside: avoid; }
          .break-inside-avoid { page-break-inside: avoid; }
        }
        
        @page {
          size: A4;
          margin: 2cm;
        }
      `}</style>

      {/* Control Bar - No Print */}
      <div className="bg-gray-100 border-b border-gray-300 p-4 print:hidden no-print">
        <div className="max-w-6xl mx-auto flex justify-end gap-4">
          <button
            onClick={toggleAllSections}
            className="bg-blue-600 text-white px-4 py-2 rounded font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            {expandAll ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            {expandAll ? 'Collapse All' : 'Expand All'}
          </button>
          <button
            onClick={handlePrint}
            className="bg-green-600 text-white px-4 py-2 rounded font-semibold hover:bg-green-700 transition-colors flex items-center gap-2"
          >
            <Printer size={18} />
            Print / Save as PDF
          </button>
        </div>
      </div>

      {/* Document Header - Print Only */}
      <div className="hidden print:block text-center mb-8 pb-4 border-b-2 border-gray-300">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Appendix 4: Code Documentation</h1>
        <h2 className="text-xl text-gray-700 mb-2">ChildTrack Attendance Management System</h2>
        <p className="text-gray-600">Complete JavaScript Implementation Reference</p>
        <p className="text-sm text-gray-500 mt-2">
          Generated: {new Date().toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </p>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Table of Contents */}
        <div className="bg-gray-50 border-2 border-gray-300 rounded-lg p-6 mb-8 break-inside-avoid">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">📑 Table of Contents</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
            {snippets.map((snippet, index) => (
              <div key={index} className="flex items-start gap-2">
                <span className="font-bold text-blue-600">{index + 1}.</span>
                <span className="text-gray-700">{snippet.title}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Code Snippets */}
        <div className="space-y-6">
          {snippets.map((snippet, index) => (
            <CodeSnippet
              key={index}
              number={index + 1}
              {...snippet}
              expanded={expandedSections[index]}
              onToggle={() => toggleSection(index)}
            />
          ))}
        </div>

        {/* Implementation Notes */}
        <div className="mt-8 bg-blue-50 border-2 border-blue-300 rounded-lg p-6 break-inside-avoid">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">📝 Implementation Notes</h2>
          <ul className="space-y-2 text-gray-700 text-sm leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold text-lg">•</span>
              <span>All code snippets use modern ES6+ JavaScript syntax with async/await patterns</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold text-lg">•</span>
              <span>IndexedDB is used for offline photo storage with automatic synchronization</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold text-lg">•</span>
              <span>Photo cooldown system prevents duplicate captures within 10 seconds</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold text-lg">•</span>
              <span>7-second countdown notification provides time for students to prepare for photo</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold text-lg">•</span>
              <span>Photos are captured for both new attendance records and duplicate scans</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold text-lg">•</span>
              <span>SMS notifications via ESP32 module with timeout protection (15 seconds)</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold text-lg">•</span>
              <span>All timestamps use Philippine timezone (Asia/Manila) for consistency</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold text-lg">•</span>
              <span>Hardware scanner (Teklead DT4) uses buffer management for rapid consecutive scans</span>
            </li>
          </ul>
        </div>

        {/* Technical Specifications */}
        <div className="mt-6 bg-gray-50 border-2 border-gray-300 rounded-lg p-6 break-inside-avoid">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">⚙️ Technical Specifications</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-bold text-gray-700 mb-2">Backend API:</p>
              <ul className="space-y-1 text-gray-600 ml-4">
                <li>• REST API with Token Authentication</li>
                <li>• Django REST Framework</li>
                <li>• PostgreSQL Database</li>
                <li>• Hosted on Render.com</li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-gray-700 mb-2">Frontend Technologies:</p>
              <ul className="space-y-1 text-gray-600 ml-4">
                <li>• Vanilla JavaScript (ES6+)</li>
                <li>• Bootstrap 5.3</li>
                <li>• ExcelJS for reports</li>
                <li>• jsQR for image scanning</li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-gray-700 mb-2">Storage Solutions:</p>
              <ul className="space-y-1 text-gray-600 ml-4">
                <li>• IndexedDB for photos</li>
                <li>• LocalStorage for settings</li>
                <li>• Session management</li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-gray-700 mb-2">Hardware Integration:</p>
              <ul className="space-y-1 text-gray-600 ml-4">
                <li>• Teklead DT4 QR Scanner</li>
                <li>• ESP32 SMS Module</li>
                <li>• Webcam for photos</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-6 border-t-2 border-gray-300 text-center text-sm text-gray-600 break-inside-avoid">
          <p className="font-bold text-gray-900 mb-2">ChildTrack Attendance Management System</p>
          <p>Version 2.1 • Complete JavaScript Implementation</p>
          <p className="mt-2">© 2025 ChildTrack Project • All Rights Reserved</p>
          <p className="mt-1 text-xs">This document contains proprietary code for educational and reference purposes</p>
        </div>
      </div>
    </div>
  );
};

export default AppendixDocument;