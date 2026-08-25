/**
 * Amar Sarathi Uttar Dinajpur - Single-Page Application Portal Script
 * All 4 sections visible continuously on one page with sticky index navigation,
 * real-time validations, dynamic Voter ID logic, drag & drop file previews,
 * vehicle fee calculator, and printable receipt modal.
 */

document.addEventListener('DOMContentLoaded', () => {
  // DOM Element References
  const form = document.getElementById('applicationForm');
  const navItems = document.querySelectorAll('.nav-item');
  const sections = document.querySelectorAll('.form-section');

  // Input Field References
  const fullNameInput = document.getElementById('fullName');
  const mobileInput = document.getElementById('mobileNumber');
  const emailInput = document.getElementById('emailAddress');
  const dobInput = document.getElementById('dob');
  const bloodGroupInput = document.getElementById('bloodGroup');
  const blockInput = document.getElementById('blockMunicipality');
  const villageInput = document.getElementById('villageWard');
  const postOfficeInput = document.getElementById('postOffice');
  const pinCodeInput = document.getElementById('pinCode');
  const panInput = document.getElementById('panNumber');
  const declarationCheck = document.getElementById('declarationCheck');

  // Radio Groups
  const voterIdRadios = document.querySelectorAll('input[name="hasVoterId"]');
  const vehicleRadios = document.querySelectorAll('input[name="vehicleType"]');

  // Conditional Upload Wrappers & Tags
  const voterIdNoticeText = document.getElementById('voterIdNoticeText');
  const voterIdUploadWrapper = document.getElementById('voterIdUploadWrapper');
  const voterIdReqTag = document.getElementById('voterIdReqTag');
  const admitCardTag = document.getElementById('admitCardTag');
  const bankPassbookTag = document.getElementById('bankPassbookTag');
  const fileVoterId = document.getElementById('file-voterId');

  // Payment Display Elements
  const payTotalDisplay = document.getElementById('payTotalDisplay');
  const copyUpiBtn = document.getElementById('copyUpiBtn');
  const vehicleCardMcwg = document.getElementById('vcard-mcwg');
  const vehicleCardMcwgLmv = document.getElementById('vcard-mcwglmv');

  // --------------------------------------------------------------------------
  // ADMIN GOOGLE SHEETS & DRIVE WEBHOOK CONFIGURATION
  // --------------------------------------------------------------------------
  const ADMIN_SHEET_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbxcRyOWTcBcYcMCvuQRZSKN6eVbgu3l9QiKrHWNCgYxaN0jowUuz7rVeCHi3TierrImOA/exec';

  // Modal Elements
  const receiptModal = document.getElementById('receiptModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const printReceiptBtn = document.getElementById('printReceiptBtn');
  const toastMsg = document.getElementById('toastMsg');

  // Set max DOB to 18 years ago today
  const today = new Date();
  const eighteenYearsAgo = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
  dobInput.max = eighteenYearsAgo.toISOString().split('T')[0];

  // --------------------------------------------------------------------------
  // 1. STICKY NAV SCROLL & INTERSECTION OBSERVER
  // --------------------------------------------------------------------------
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = item.getAttribute('data-target');
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // IntersectionObserver to highlight active nav item on scroll
  const observerOptions = {
    root: null,
    rootMargin: '-20% 0px -60% 0px',
    threshold: 0
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navItems.forEach(item => {
          if (item.getAttribute('data-target') === id) {
            item.classList.add('active');
          } else {
            item.classList.remove('active');
          }
        });
      }
    });
  }, observerOptions);

  sections.forEach(section => observer.observe(section));

  // --------------------------------------------------------------------------
  // 2. REAL-TIME INPUT VALIDATION & FORMATTING
  // --------------------------------------------------------------------------
  
  // Format Mobile Number to 10 digits (no starting digit restriction)
  mobileInput.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
    validateField(mobileInput, /^\d{10}$/, 'err-mobileNumber');
    autoSaveDraft();
  });

  // Format PIN Code to 6 digits
  pinCodeInput.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
    validateField(pinCodeInput, /^\d{6}$/, 'err-pinCode');
    autoSaveDraft();
  });

  // Format PAN Number to Uppercase & Match standard regex
  panInput.addEventListener('input', (e) => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    validateField(panInput, /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'err-panNumber');
    autoSaveDraft();
  });

  // Add change/input listeners for auto-draft
  [fullNameInput, emailInput, dobInput, bloodGroupInput, blockInput, villageInput, postOfficeInput].forEach(el => {
    el.addEventListener('input', () => autoSaveDraft());
    el.addEventListener('change', () => autoSaveDraft());
  });

  // Generic Field Validator
  function validateField(inputElement, regexPattern, errorElementId) {
    const val = inputElement.value.trim();
    const errEl = document.getElementById(errorElementId);
    let isValid = false;

    if (regexPattern) {
      isValid = regexPattern.test(val);
    } else {
      isValid = val.length > 0;
    }

    if (isValid) {
      inputElement.classList.remove('invalid');
      inputElement.classList.add('valid');
      if (errEl) errEl.style.display = 'none';
    } else {
      inputElement.classList.remove('valid');
      inputElement.classList.add('invalid');
      if (errEl) errEl.style.display = 'block';
    }

    return isValid;
  }

  // Entire Form Validator
  function validateEntireForm() {
    let firstInvalidEl = null;

    // Section 1 checks
    const vName = validateField(fullNameInput, /^[a-zA-Z\s.]{3,60}$/, 'err-fullName');
    if (!vName && !firstInvalidEl) firstInvalidEl = fullNameInput;

    const vMob = validateField(mobileInput, /^\d{10}$/, 'err-mobileNumber');
    if (!vMob && !firstInvalidEl) firstInvalidEl = mobileInput;

    const vMail = validateField(emailInput, /^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'err-emailAddress');
    if (!vMail && !firstInvalidEl) firstInvalidEl = emailInput;

    // Section 2 checks
    const vDob = validateField(dobInput, null, 'err-dob');
    if (!vDob && !firstInvalidEl) firstInvalidEl = dobInput;

    const vBlood = validateField(bloodGroupInput, null, 'err-bloodGroup');
    if (!vBlood && !firstInvalidEl) firstInvalidEl = bloodGroupInput;

    const vBlock = validateField(blockInput, null, 'err-blockMunicipality');
    if (!vBlock && !firstInvalidEl) firstInvalidEl = blockInput;

    const vVill = validateField(villageInput, null, 'err-villageWard');
    if (!vVill && !firstInvalidEl) firstInvalidEl = villageInput;

    const vPO = validateField(postOfficeInput, null, 'err-postOffice');
    if (!vPO && !firstInvalidEl) firstInvalidEl = postOfficeInput;

    const vPin = validateField(pinCodeInput, /^\d{6}$/, 'err-pinCode');
    if (!vPin && !firstInvalidEl) firstInvalidEl = pinCodeInput;

    // Section 3 checks
    const vPanNum = validateField(panInput, /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'err-panNumber');
    if (!vPanNum && !firstInvalidEl) firstInvalidEl = panInput;

    const selectedVoterIdOpt = document.querySelector('input[name="hasVoterId"]:checked')?.value || 'Yes';
    let vDocId = true;

    if (selectedVoterIdOpt === 'Yes') {
      const fileVoter = document.getElementById('file-voterId');
      vDocId = !!(fileVoter && fileVoter.files && fileVoter.files.length > 0);
      if (!vDocId && !firstInvalidEl) firstInvalidEl = document.getElementById('drop-voterId');
    } else {
      const fileAdmit = document.getElementById('file-admitCard');
      const filePass = document.getElementById('file-bankPassbook');
      vDocId = !!((fileAdmit && fileAdmit.files && fileAdmit.files.length > 0) || (filePass && filePass.files && filePass.files.length > 0));
      if (!vDocId && !firstInvalidEl) firstInvalidEl = document.getElementById('drop-admitCard');
    }

    const filePanCard = document.getElementById('file-panCard');
    const filePhoto = document.getElementById('file-photo');
    const fileSignature = document.getElementById('file-signature');
    const filePayment = document.getElementById('file-paymentProof');

    const vPanDoc = !!(filePanCard && filePanCard.files && filePanCard.files.length > 0);
    const vPhotoDoc = !!(filePhoto && filePhoto.files && filePhoto.files.length > 0);
    const vSignDoc = !!(fileSignature && fileSignature.files && fileSignature.files.length > 0);
    const vPaymentDoc = !!(filePayment && filePayment.files && filePayment.files.length > 0);

    if (!vPanDoc) {
      const errPan = document.getElementById('err-panCard');
      if (errPan) errPan.style.display = 'block';
      if (!firstInvalidEl) firstInvalidEl = document.getElementById('drop-panCard');
    }
    if (!vPhotoDoc) {
      const errPhoto = document.getElementById('err-photo');
      if (errPhoto) errPhoto.style.display = 'block';
      if (!firstInvalidEl) firstInvalidEl = document.getElementById('drop-photo');
    }
    if (!vSignDoc) {
      const errSign = document.getElementById('err-signature');
      if (errSign) errSign.style.display = 'block';
      if (!firstInvalidEl) firstInvalidEl = document.getElementById('drop-signature');
    }
    if (!vPaymentDoc) {
      const errPay = document.getElementById('err-paymentProof');
      if (errPay) errPay.style.display = 'block';
      if (!firstInvalidEl) firstInvalidEl = document.getElementById('drop-paymentProof');
    }

    const isDecChecked = declarationCheck ? declarationCheck.checked : true;
    if (!isDecChecked) {
      const errDec = document.getElementById('err-declarationCheck');
      if (errDec) errDec.style.display = 'block';
      if (!firstInvalidEl) firstInvalidEl = declarationCheck;
    } else {
      const errDec = document.getElementById('err-declarationCheck');
      if (errDec) errDec.style.display = 'none';
    }

    const isAllValid = vName && vMob && vMail && vDob && vBlood && vBlock && vVill && vPO && vPin && vPanNum && vDocId && vPanDoc && vPhotoDoc && vSignDoc && vPaymentDoc && isDecChecked;

    if (!isAllValid && firstInvalidEl) {
      firstInvalidEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (typeof firstInvalidEl.focus === 'function') firstInvalidEl.focus();

      let missingMsg = 'Please complete all required fields and file uploads.';
      if (!vName) missingMsg = 'Please enter full name as per ID proof.';
      else if (!vMob) missingMsg = 'Please enter valid 10-digit mobile number.';
      else if (!vMail) missingMsg = 'Please enter valid email address.';
      else if (!vDob) missingMsg = 'Please select date of birth.';
      else if (!vBlood) missingMsg = 'Please select blood group.';
      else if (!vBlock) missingMsg = 'Please enter Block / Municipality.';
      else if (!vVill) missingMsg = 'Please enter Village / Ward.';
      else if (!vPO) missingMsg = 'Please enter Post Office.';
      else if (!vPin) missingMsg = 'Please enter 6-digit PIN code.';
      else if (!vPanNum) missingMsg = 'Please enter valid PAN number (e.g. ABCDE1234F).';
      else if (!vDocId) missingMsg = selectedVoterIdOpt === 'Yes' ? 'Please upload Voter ID Card.' : 'Please upload Admit Card or Passbook.';
      else if (!vPanDoc) missingMsg = 'Please upload PAN Card document.';
      else if (!vPhotoDoc) missingMsg = 'Please upload Passport Photo.';
      else if (!vSignDoc) missingMsg = 'Please upload Signature image.';
      else if (!vPaymentDoc) missingMsg = 'Please upload Payment Proof Screenshot.';
      else if (!isDecChecked) missingMsg = 'Please check the declaration box before submitting.';

      showToast(`⚠️ ${missingMsg}`);
    }

    return isAllValid;
  }

  // --------------------------------------------------------------------------
  // 3. DYNAMIC VOTER ID SELECTION & ALTERNATIVE DOCUMENTS LOGIC
  // --------------------------------------------------------------------------
  const admitCardWrapper = document.getElementById('admitCardUploadWrapper');
  const bankPassbookWrapper = document.getElementById('bankPassbookUploadWrapper');

  voterIdRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      voterIdRadios.forEach(r => {
        const card = r.closest('.radio-card');
        if (r.checked) {
          card.classList.add('active-radio');
        } else {
          card.classList.remove('active-radio');
        }
      });

      const hasVoterId = e.target.value === 'Yes';
      updateVoterIdRequirements(hasVoterId);
      autoSaveDraft();
    });
  });

  function updateVoterIdRequirements(hasVoterId) {
    if (hasVoterId) {
      voterIdNoticeText.textContent = 'Based on your selection, Voter ID Card is required as primary identity proof.';
      voterIdUploadWrapper.classList.remove('hidden');
      if (admitCardWrapper) admitCardWrapper.classList.add('hidden');
      if (bankPassbookWrapper) bankPassbookWrapper.classList.add('hidden');
      fileVoterId.required = true;
    } else {
      voterIdNoticeText.textContent = 'Voter ID not available. Please upload either 10th/12th Admit Card OR Bank Passbook as alternative proof.';
      voterIdUploadWrapper.classList.add('hidden');
      if (admitCardWrapper) admitCardWrapper.classList.remove('hidden');
      if (bankPassbookWrapper) bankPassbookWrapper.classList.remove('hidden');
      fileVoterId.required = false;
    }
  }

  // Initial call on page load
  const initialVoterIdVal = document.querySelector('input[name="hasVoterId"]:checked')?.value || 'Yes';
  updateVoterIdRequirements(initialVoterIdVal === 'Yes');

  // --------------------------------------------------------------------------
  // 4. DRAG-AND-DROP FILE UPLOADER & PREVIEW CONTROLLER
  // --------------------------------------------------------------------------
  const uploadFields = ['voterId', 'admitCard', 'bankPassbook', 'panCard', 'photo', 'signature', 'paymentProof'];

  uploadFields.forEach(fieldKey => {
    const dropZone = document.getElementById(`drop-${fieldKey}`);
    const fileInput = document.getElementById(`file-${fieldKey}`);
    const previewBar = document.getElementById(`preview-${fieldKey}`);

    if (!dropZone || !fileInput) return;

    ['dragenter', 'dragover'].forEach(eventName => {
      dropZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach(eventName => {
      dropZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
      });
    });

    dropZone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const files = dt.files;
      if (files.length > 0) {
        fileInput.files = files;
        handleFileSelected(fieldKey, files[0]);
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (fileInput.files.length > 0) {
        handleFileSelected(fieldKey, fileInput.files[0]);
      }
    });
  });

  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB in bytes

  function handleFileSelected(fieldKey, file) {
    const dropZone = document.getElementById(`drop-${fieldKey}`);
    const previewBar = document.getElementById(`preview-${fieldKey}`);
    const fileInput = document.getElementById(`file-${fieldKey}`);
    const errEl = document.getElementById(`err-${fieldKey}`);

    if (file.size > MAX_FILE_SIZE) {
      alert(`File "${file.name}" (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds the maximum allowed size of 10MB. Please choose a file smaller than 10MB.`);
      if (fileInput) fileInput.value = '';
      return;
    }

    if (errEl) errEl.style.display = 'none';

    if (previewBar) {
      const nameEl = previewBar.querySelector('.file-name');
      const sizeEl = previewBar.querySelector('.file-size');

      if (nameEl) nameEl.textContent = file.name;
      if (sizeEl) sizeEl.textContent = `(${(file.size / 1024).toFixed(0)} KB)`;

      previewBar.classList.remove('hidden');
    }

    dropZone.classList.add('has-file');
    const content = dropZone.querySelector('.drop-zone-content');
    if (content) content.style.display = 'none';
  }

  document.querySelectorAll('.remove-file-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const fieldKey = btn.getAttribute('data-target');
      const fileInput = document.getElementById(`file-${fieldKey}`);
      const dropZone = document.getElementById(`drop-${fieldKey}`);
      const previewBar = document.getElementById(`preview-${fieldKey}`);
      const content = dropZone.querySelector('.drop-zone-content');

      if (fileInput) fileInput.value = '';
      if (previewBar) previewBar.classList.add('hidden');
      if (dropZone) dropZone.classList.remove('has-file');
      if (content) content.style.display = 'flex';
    });
  });

  // --------------------------------------------------------------------------
  // 5. VEHICLE SELECTION & PAYMENT CALCULATOR
  // --------------------------------------------------------------------------
  vehicleRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      const price = e.target.getAttribute('data-price');
      payTotalDisplay.innerHTML = `Total Payable: <strong>₹${price}</strong>`;

      if (e.target.value === 'MCWG') {
        vehicleCardMcwg.classList.add('active-vehicle');
        vehicleCardMcwgLmv.classList.remove('active-vehicle');
      } else {
        vehicleCardMcwgLmv.classList.add('active-vehicle');
        vehicleCardMcwg.classList.remove('active-vehicle');
      }
      autoSaveDraft();
    });
  });

  copyUpiBtn.addEventListener('click', () => {
    navigator.clipboard.writeText('amarsarathi.ud@sbi').then(() => {
      copyUpiBtn.textContent = 'Copied!';
      setTimeout(() => { copyUpiBtn.textContent = 'Copy'; }, 2000);
    });
  });

  // Helper: Read file input as base64 object for Google Drive upload
  function getFileBase64(fileInputId) {
    return new Promise((resolve) => {
      const input = document.getElementById(fileInputId);
      if (!input || !input.files || input.files.length === 0) {
        resolve(null);
        return;
      }
      const file = input.files[0];
      const reader = new FileReader();
      reader.onload = function(e) {
        const base64Str = e.target.result.split(',')[1];
        resolve({
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          base64: base64Str
        });
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  // --------------------------------------------------------------------------
  // 6. FORM SUBMISSION & RECEIPT MODAL GENERATOR
  // --------------------------------------------------------------------------
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!validateEntireForm()) {
      return;
    }

    const submitBtn = document.getElementById('submitAppBtn');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `⌛ Submitting Application...`;
    }

    try {
      const randomRef = 'ASUD-2026-' + Math.floor(10000 + Math.random() * 90000);
      const selectedVehicle = document.querySelector('input[name="vehicleType"]:checked');
      const vehicleVal = selectedVehicle ? selectedVehicle.value : 'MCWG';
      const vehiclePrice = selectedVehicle ? selectedVehicle.getAttribute('data-price') : '440';
      const vehicleName = vehicleVal === 'MCWG' ? 'MCWG (Two Wheeler)' : 'MCWG + LMV (Two + Four Wheeler)';
      const dateStr = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

      document.getElementById('recAppNum').textContent = randomRef;
      document.getElementById('recName').textContent = fullNameInput.value || 'N/A';
      document.getElementById('recMobile').textContent = '+91 ' + (mobileInput.value || 'N/A');
      document.getElementById('recDob').textContent = dobInput.value || 'N/A';
      document.getElementById('recBlood').textContent = bloodGroupInput.value || 'N/A';
      document.getElementById('recBlock').textContent = blockInput.value || 'N/A';
      document.getElementById('recVehicle').textContent = vehicleName;
      document.getElementById('recFee').textContent = '₹' + vehiclePrice;
      document.getElementById('recDate').textContent = dateStr;

      // Open upload progress modal
      const progressModal = document.getElementById('uploadProgressModal');
      const progressFill = document.getElementById('uploadProgressBarFill');
      const progressStepText = document.getElementById('uploadProgressStepText');
      const progressPercent = document.getElementById('uploadProgressPercent');
      const progressCount = document.getElementById('uploadProgressCount');

      if (progressModal) progressModal.classList.remove('hidden');

      function setUploadProgress(step, total, labelText) {
        const percent = Math.round((step / total) * 100);
        if (progressFill) progressFill.style.width = percent + '%';
        if (progressPercent) progressPercent.textContent = percent + '%';
        if (progressCount) progressCount.textContent = `${step} / ${total} Files`;
        if (progressStepText) progressStepText.textContent = labelText;
      }

      setUploadProgress(1, 7, 'Processing Voter ID Card...');
      const voterIdFile = await getFileBase64('file-voterId');

      setUploadProgress(2, 7, 'Processing Admit Card / Passbook...');
      const admitCardFile = await getFileBase64('file-admitCard');
      const bankPassbookFile = await getFileBase64('file-bankPassbook');

      setUploadProgress(3, 7, 'Processing PAN Card document...');
      const panCardFile = await getFileBase64('file-panCard');

      setUploadProgress(4, 7, 'Processing Passport Photograph...');
      const photoFile = await getFileBase64('file-photo');

      setUploadProgress(5, 7, 'Processing Signature image...');
      const signatureFile = await getFileBase64('file-signature');

      setUploadProgress(6, 7, 'Processing Payment Proof Screenshot...');
      const paymentProofFile = await getFileBase64('file-paymentProof');

      setUploadProgress(7, 7, 'Syncing to Admin Google Sheet & Drive...');

      const hasVoterIdVal = document.querySelector('input[name="hasVoterId"]:checked')?.value || 'Yes';
      const timestampStr = new Date().toLocaleString('en-IN');

      const newSubmission = {
        appNum: randomRef,
        timestamp: timestampStr,
        fullName: fullNameInput.value,
        mobile: '+91 ' + mobileInput.value,
        email: emailInput.value,
        dob: dobInput.value,
        bloodGroup: bloodGroupInput.value,
        block: blockInput.value,
        village: villageInput.value,
        postOffice: postOfficeInput.value,
        pin: pinCodeInput.value,
        hasVoterId: hasVoterIdVal,
        voterIdDoc: voterIdFile?.name || (hasVoterIdVal === 'Yes' ? 'Uploaded' : 'N/A'),
        admitCardDoc: admitCardFile?.name || (hasVoterIdVal === 'No' ? 'Uploaded' : 'N/A'),
        bankPassbookDoc: bankPassbookFile?.name || 'N/A',
        pan: panInput.value,
        panDoc: panCardFile?.name || 'Uploaded',
        photoDoc: photoFile?.name || 'Uploaded',
        signatureDoc: signatureFile?.name || 'Uploaded',
        vehicleType: vehicleName,
        paymentProofDoc: paymentProofFile?.name || 'Uploaded',
        fee: '₹' + vehiclePrice,
        date: dateStr,
        // Base64 file objects for Apps Script Google Drive Storage
        voterIdFile: voterIdFile,
        admitCardFile: admitCardFile,
        bankPassbookFile: bankPassbookFile,
        panCardFile: panCardFile,
        photoFile: photoFile,
        signatureFile: signatureFile,
        paymentProofFile: paymentProofFile
      };

      // Save to localStorage Submissions list
      const storedSubs = JSON.parse(localStorage.getItem('amarSarathiSubmissions') || '[]');
      storedSubs.unshift(newSubmission);
      localStorage.setItem('amarSarathiSubmissions', JSON.stringify(storedSubs));

      // Stream live entry directly to Admin's Google Sheet & Google Drive
      const webhookUrl = ADMIN_SHEET_WEBHOOK_URL || localStorage.getItem('amarSarathiWebhookUrl');
      if (webhookUrl && webhookUrl.trim().length > 5) {
        fetch(webhookUrl.trim(), {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain' },
          body: JSON.stringify(newSubmission)
        }).then(() => console.log('Successfully posted live entry to Admin Google Sheet!'))
          .catch(err => console.log('Admin Google Sheet post note:', err));
      }

      if (progressModal) progressModal.classList.add('hidden');
      receiptModal.classList.remove('hidden');
      localStorage.removeItem('amarSarathiDraft');
    } catch (err) {
      console.error('Submission error:', err);
      showToast('⚠️ Submission error: ' + err.message);
    } finally {
      if (progressModal) progressModal.classList.add('hidden');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg> Submit Complete Application`;
      }
    }
  });

  // Attach explicit click listener on submit button
  const submitAppBtn = document.getElementById('submitAppBtn');
  submitAppBtn?.addEventListener('click', (e) => {
    if (form) {
      if (typeof form.requestSubmit === 'function') {
        form.requestSubmit();
      } else {
        form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      }
    }
  });

  // Modal Close & Reset Form for Consecutive Submissions
  function resetFormForNewSubmission() {
    form.reset();
    localStorage.removeItem('amarSarathiDraft');

    // Clear file inputs & dropzone text previews
    document.querySelectorAll('.file-input').forEach(input => { input.value = ''; });
    document.querySelectorAll('.dropzone').forEach(dropzone => {
      dropzone.classList.remove('has-file');
      const textSpan = dropzone.querySelector('.dropzone-text span');
      if (textSpan) textSpan.textContent = 'Drag & drop file here or click to browse';
    });

    // Clear validation error highlights
    document.querySelectorAll('.form-input, .form-select').forEach(el => {
      el.classList.remove('error-border');
    });
    document.querySelectorAll('.error-msg').forEach(el => { el.textContent = ''; });

    // Reset Voter ID view state (default Yes)
    const voterYesRadio = document.querySelector('input[name="hasVoterId"][value="Yes"]');
    if (voterYesRadio) {
      voterYesRadio.checked = true;
      updateVoterIdRequirements(true);
    }

    // Reset Vehicle Selection state (default MCWG ₹440)
    const vehicleMcwgRadio = document.querySelector('input[name="vehicleType"][value="MCWG"]');
    if (vehicleMcwgRadio) {
      vehicleMcwgRadio.checked = true;
      vehicleCardMcwg.classList.add('active-vehicle');
      vehicleCardMcwgLmv.classList.remove('active-vehicle');
      payTotalDisplay.textContent = '₹440';
    }

    // Hide receipt modal & scroll to top
    receiptModal.classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('Ready for new application submission!');
  }

  document.getElementById('closeModalBtn')?.addEventListener('click', resetFormForNewSubmission);
  document.getElementById('xCloseReceiptBtn')?.addEventListener('click', resetFormForNewSubmission);

  // Close receipt modal when clicking outside modal-card on backdrop
  receiptModal?.addEventListener('click', (e) => {
    if (e.target === receiptModal) {
      resetFormForNewSubmission();
    }
  });

  printReceiptBtn.addEventListener('click', () => {
    window.print();
  });

  // Receipt CSV Download
  document.getElementById('downloadRecCsvBtn')?.addEventListener('click', () => {
    const currentRef = document.getElementById('recAppNum').textContent;
    const storedSubs = JSON.parse(localStorage.getItem('amarSarathiSubmissions') || '[]');
    const currentSub = storedSubs.find(s => s.appNum === currentRef) || storedSubs[0];
    if (currentSub) {
      exportToCSV([currentSub], `${currentRef}_Submission.csv`);
    }
  });

  // Utility: Export Array of Objects to CSV
  function exportToCSV(dataArray, filename) {
    if (!dataArray || dataArray.length === 0) return;

    const headers = [
      'Timestamp',
      'Full Name (as per ID proof)',
      'Mobile Number',
      'Email Address',
      'Date of Birth',
      'Blood Group',
      'Block / Municipality / Gram Panchayat',
      'Village / Ward Name',
      'Post Office',
      'PIN Code',
      'Do you have a Voter ID Card?',
      'Voter ID Card',
      'Upload 10th/12th Admit Card',
      'Upload Bank Passbook',
      'PAN Number',
      'Upload PAN Card',
      'Upload Photo',
      'Upload Signature',
      'Vehicle Type',
      'Upload Payment Proof Screenshot'
    ];
    
    const rows = dataArray.map(s => [
      `"${s.timestamp || ''}"`,
      `"${s.fullName || ''}"`,
      `"${s.mobile || ''}"`,
      `"${s.email || ''}"`,
      `"${s.dob || ''}"`,
      `"${s.bloodGroup || ''}"`,
      `"${s.block || ''}"`,
      `"${s.village || ''}"`,
      `"${s.postOffice || ''}"`,
      `"${s.pin || ''}"`,
      `"${s.hasVoterId || ''}"`,
      `"${s.voterIdDoc || ''}"`,
      `"${s.admitCardDoc || ''}"`,
      `"${s.bankPassbookDoc || ''}"`,
      `"${s.pan || ''}"`,
      `"${s.panDoc || ''}"`,
      `"${s.photoDoc || ''}"`,
      `"${s.signatureDoc || ''}"`,
      `"${s.vehicleType || ''}"`,
      `"${s.paymentProofDoc || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // --------------------------------------------------------------------------
  // 8. INSTANT ON-DEVICE AUTO-SAVE & RESTORE SYSTEM
  // --------------------------------------------------------------------------
  function autoSaveDraft() {
    const draftData = {
      fullName: fullNameInput.value,
      mobile: mobileInput.value,
      email: emailInput.value,
      dob: dobInput.value,
      blood: bloodGroupInput.value,
      block: blockInput.value,
      village: villageInput.value,
      postOffice: postOfficeInput.value,
      pin: pinCodeInput.value,
      pan: panInput.value,
      hasVoterId: document.querySelector('input[name="hasVoterId"]:checked')?.value || 'Yes',
      vehicleType: document.querySelector('input[name="vehicleType"]:checked')?.value || 'MCWG'
    };
    localStorage.setItem('amarSarathiDraft', JSON.stringify(draftData));
  }

  function restoreDraft() {
    const saved = localStorage.getItem('amarSarathiDraft');
    if (!saved) return;
    try {
      const data = JSON.parse(saved);
      if (data.fullName) fullNameInput.value = data.fullName;
      if (data.mobile) mobileInput.value = data.mobile;
      if (data.email) emailInput.value = data.email;
      if (data.dob) dobInput.value = data.dob;
      if (data.blood) bloodGroupInput.value = data.blood;
      if (data.block) blockInput.value = data.block;
      if (data.village) villageInput.value = data.village;
      if (data.postOffice) postOfficeInput.value = data.postOffice;
      if (data.pin) pinCodeInput.value = data.pin;
      if (data.pan) panInput.value = data.pan;

      if (data.hasVoterId) {
        const targetRadio = document.querySelector(`input[name="hasVoterId"][value="${data.hasVoterId}"]`);
        if (targetRadio) {
          targetRadio.checked = true;
          updateVoterIdRequirements(data.hasVoterId === 'Yes');
        }
      }

      if (data.vehicleType) {
        const targetVRadio = document.querySelector(`input[name="vehicleType"][value="${data.vehicleType}"]`);
        if (targetVRadio) {
          targetVRadio.checked = true;
          if (data.vehicleType === 'MCWG_LMV') {
            vehicleCardMcwgLmv.classList.add('active-vehicle');
            vehicleCardMcwg.classList.remove('active-vehicle');
            payTotalDisplay.textContent = '₹590';
          } else {
            vehicleCardMcwg.classList.add('active-vehicle');
            vehicleCardMcwgLmv.classList.remove('active-vehicle');
            payTotalDisplay.textContent = '₹440';
          }
        }
      }
    } catch (e) {
      console.log('Draft restore note:', e);
    }
  }

  // Attach instant save listener to ALL form inputs & radio groups
  form.addEventListener('input', autoSaveDraft);
  form.addEventListener('change', autoSaveDraft);

  // Restore saved draft immediately on page load
  restoreDraft();

  function showToast(msg) {
    toastMsg.textContent = msg;
    toastMsg.classList.remove('hidden');
    setTimeout(() => { toastMsg.classList.add('hidden'); }, 3500);
  }
});
