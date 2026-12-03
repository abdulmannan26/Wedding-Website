/**
 * Royal Crest Wedding Invitation Logic
 * Shaik Uzma Fathima & Syed Asad Hussain
 */

document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const heroVideo = document.getElementById('hero-video');
  const openOverlay = document.getElementById('open-overlay');
  const heroRevealed = document.getElementById('hero-revealed');
  const scrollBtn = document.getElementById('scroll-btn');
  const bgAudio = document.getElementById('bg-audio');
  const audioToggleBtn = document.getElementById('audio-toggle-btn');
  const langToggleBtn = document.getElementById('lang-toggle-btn');
  const langLabel = document.getElementById('lang-label');
  const scratchCanvas = document.getElementById('scratch-canvas');
  const cardModal = document.getElementById('card-modal');
  const viewCardBtn = document.getElementById('view-card-btn');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const addToCalendarBtn = document.getElementById('add-to-calendar-btn');
  const whatsappShareBtn = document.getElementById('whatsapp-share-btn');
  const rsvpForm = document.getElementById('rsvp-form');

  // State
  let isPlayingAudio = false;
  let isVideoOpened = false;
  let currentLang = localStorage.getItem('wedding_lang') || 'en';
  let isScratched = false;

  // ----------------------------------------------------
  // 1. Language Toggle (English <-> Urdu)
  // ----------------------------------------------------
  function setLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('wedding_lang', lang);

    if (lang === 'ur') {
      document.body.classList.remove('lang-en');
      document.body.classList.add('lang-ur');
      document.documentElement.lang = 'ur';
      document.documentElement.dir = 'rtl';
      langLabel.textContent = 'English';
      document.title = 'عزاد کی شادی کا دعوت نامہ';
    } else {
      document.body.classList.remove('lang-ur');
      document.body.classList.add('lang-en');
      document.documentElement.lang = 'en';
      document.documentElement.dir = 'ltr';
      langLabel.textContent = 'اردو';
      document.title = "Wedding Invitation of Uzad's Marriage";
    }

    // Update all elements with data-en & data-ur attributes
    document.querySelectorAll('[data-en][data-ur]').forEach(el => {
      const text = el.getAttribute(`data-${lang}`);
      if (text) {
        // preserve line breaks if html or text
        if (text.includes('\n') || text.includes('&#10;')) {
          el.innerHTML = text.replace(/\n|&#10;/g, '<br>');
        } else {
          el.textContent = text;
        }
      }
    });

    // Update form placeholders
    const nameInput = document.getElementById('guest-name');
    const msgInput = document.getElementById('guest-message');
    if (nameInput) {
      nameInput.placeholder = lang === 'ur' ? 'مثال: محمد فاروق' : 'e.g. Mohammed Farooq';
    }
    if (msgInput) {
      msgInput.placeholder = lang === 'ur' ? 'دولہا اور دلہن کے لیے دعائیں اور نیک تمنائیں...' : 'Send your prayers and heartfelt congratulations to the bride & groom...';
    }

    updateWhatsAppLink();
  }

  langToggleBtn.addEventListener('click', () => {
    setLanguage(currentLang === 'en' ? 'ur' : 'en');
  });

  // ----------------------------------------------------
  // 2. Audio Control — Web Audio API (trim 0:45 → 1:45, looped)
  // ----------------------------------------------------
  const AUDIO_START = 45;    // seconds
  const AUDIO_END   = 105;   // seconds (1 min 45 sec)

  let audioCtx = null;
  let audioBuffer = null;
  let audioSource = null;
  let gainNode = null;
  let audioLoaded = false;
  let audioLoadError = false;

  async function loadAudioBuffer() {
    if (audioLoaded || audioLoadError) return;
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      gainNode = audioCtx.createGain();
      gainNode.gain.value = 0.65;
      gainNode.connect(audioCtx.destination);

      const response = await fetch('public/assets/track2.mp3');
      const arrayBuffer = await response.arrayBuffer();
      const fullBuffer = await audioCtx.decodeAudioData(arrayBuffer);

      // Slice the segment from AUDIO_START to AUDIO_END
      const sampleRate   = fullBuffer.sampleRate;
      const startSample  = Math.floor(AUDIO_START * sampleRate);
      const endSample    = Math.min(Math.floor(AUDIO_END * sampleRate), fullBuffer.length);
      const frameCount   = endSample - startSample;

      audioBuffer = audioCtx.createBuffer(
        fullBuffer.numberOfChannels,
        frameCount,
        sampleRate
      );
      for (let ch = 0; ch < fullBuffer.numberOfChannels; ch++) {
        const src  = fullBuffer.getChannelData(ch).subarray(startSample, endSample);
        audioBuffer.getChannelData(ch).set(src);
      }

      audioLoaded = true;
    } catch (e) {
      console.warn('Web Audio failed, falling back to <audio>:', e);
      audioLoadError = true;
    }
  }

  function startWebAudioLoop() {
    if (audioSource) { try { audioSource.stop(); } catch(_){} }
    audioSource = audioCtx.createBufferSource();
    audioSource.buffer = audioBuffer;
    audioSource.loop   = true;
    audioSource.connect(gainNode);
    audioSource.start(0);
  }

  async function playAudio() {
    if (!audioLoaded && !audioLoadError) {
      await loadAudioBuffer();
    }

    if (audioLoaded) {
      if (audioCtx.state === 'suspended') await audioCtx.resume();
      startWebAudioLoop();
      isPlayingAudio = true;
      audioToggleBtn.classList.add('playing');
    } else {
      // Fallback: plain <audio> element
      bgAudio.currentTime = AUDIO_START;
      bgAudio.volume = 0.65;
      bgAudio.play().then(() => {
        isPlayingAudio = true;
        audioToggleBtn.classList.add('playing');
        // Manual loop fallback
        bgAudio.ontimeupdate = () => {
          if (bgAudio.currentTime >= AUDIO_END) {
            bgAudio.currentTime = AUDIO_START;
          }
        };
      }).catch(err => {
        console.log('Audio autoplay prevented by browser policy:', err);
      });
    }
  }

  function pauseAudio() {
    if (audioLoaded && audioCtx) {
      if (audioSource) { try { audioSource.stop(); } catch(_){} audioSource = null; }
      audioCtx.suspend();
    } else {
      bgAudio.pause();
    }
    isPlayingAudio = false;
    audioToggleBtn.classList.remove('playing');
  }

  audioToggleBtn.addEventListener('click', () => {
    if (isPlayingAudio) {
      pauseAudio();
    } else {
      playAudio();
    }
  });

  // ----------------------------------------------------
  // 3. Hero Video & Palace Door Opening Sequence
  // ----------------------------------------------------
  function triggerInvitationOpen() {
    if (isVideoOpened) return;
    isVideoOpened = true;

    // Hide wax seal overlay
    openOverlay.classList.add('hidden');

    // Start video playback
    heroVideo.currentTime = 0;
    heroVideo.play().catch(e => console.log('Video play error:', e));

    // Start background music
    playAudio();

    // After 5.6s (when the 3D palace doors open completely):
    setTimeout(() => {
      heroRevealed.classList.add('visible');
      scrollBtn.classList.add('visible');
    }, 5600);
  }

  openOverlay.addEventListener('click', triggerInvitationOpen);
  openOverlay.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerInvitationOpen();
    }
  });
  heroVideo.addEventListener('click', triggerInvitationOpen);

  // ----------------------------------------------------
  // 4. Interactive Heart Scratch Card
  // ----------------------------------------------------
  function initScratchCard() {
    const ctx = scratchCanvas.getContext('2d');
    const rect = scratchCanvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    const width = rect.width;
    const height = rect.height;

    scratchCanvas.width = width * dpr;
    scratchCanvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Draw rich golden burgundy gradient
    const grad = ctx.createRadialGradient(width * 0.4, height * 0.35, 10, width * 0.5, height * 0.5, Math.max(width, height) * 0.75);
    grad.addColorStop(0, '#c9826f');
    grad.addColorStop(0.45, '#9a4a3c');
    grad.addColorStop(1, '#71352b');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Add gold and sparkle specks
    for (let i = 0; i < 400; i++) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      const r = Math.random() < 0.7 ? 1 : 2;
      ctx.fillStyle = `rgba(255, 246, 229, ${0.4 + Math.random() * 0.5})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dark edge vignette
    const vig = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.2, width / 2, height / 2, Math.max(width, height) * 0.7);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Scratching logic
    let isDrawing = false;
    let lastPoint = null;
    let scratchCount = 0;

    function getCoords(e) {
      const box = scratchCanvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: clientX - box.left,
        y: clientY - box.top
      };
    }

    function scratch(e) {
      if (!isDrawing || isScratched) return;
      e.preventDefault();

      const point = getCoords(e);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 42;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (lastPoint) {
        ctx.beginPath();
        ctx.moveTo(lastPoint.x, lastPoint.y);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(point.x, point.y, 21, 0, Math.PI * 2);
        ctx.fill();
      }
      lastPoint = point;

      scratchCount++;
      if (scratchCount % 8 === 0) {
        checkScratchPercentage();
      }
    }

    function checkScratchPercentage() {
      const imgData = ctx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height);
      const data = imgData.data;
      let clearPixels = 0;
      const totalSampled = data.length / 16; // sample every 4th pixel

      for (let i = 3; i < data.length; i += 16) {
        if (data[i] < 128) {
          clearPixels++;
        }
      }

      const ratio = clearPixels / totalSampled;
      if (ratio > 0.32) {
        revealCard();
      }
    }

    function revealCard() {
      if (isScratched) return;
      isScratched = true;

      // Animate canvas fade out
      scratchCanvas.style.transition = 'opacity 0.6s ease';
      scratchCanvas.style.opacity = '0';
      setTimeout(() => {
        scratchCanvas.style.display = 'none';
      }, 600);

      // Trigger Celebration Confetti Blast
      fireConfetti();

      // Update heading text
      const heading = document.getElementById('scratch-heading');
      if (heading) {
        heading.textContent = currentLang === 'ur' ? 'ہماری نئی زندگی کا آغاز' : 'Our Forever Begins';
      }
      const hint = document.getElementById('scratch-hint-text');
      if (hint) {
        hint.innerHTML = currentLang === 'ur' ? '✨ مبارک ہو! تاریخ کا انکشاف ہو چکا ہے ✨' : '✨ Revealed! We look forward to seeing you ✨';
      }
    }

    scratchCanvas.addEventListener('mousedown', e => {
      isDrawing = true;
      lastPoint = getCoords(e);
    });

    scratchCanvas.addEventListener('mousemove', scratch);
    window.addEventListener('mouseup', () => {
      isDrawing = false;
      lastPoint = null;
    });

    scratchCanvas.addEventListener('touchstart', e => {
      isDrawing = true;
      lastPoint = getCoords(e);
    }, { passive: false });

    scratchCanvas.addEventListener('touchmove', scratch, { passive: false });
    window.addEventListener('touchend', () => {
      isDrawing = false;
      lastPoint = null;
    });
  }

  // ----------------------------------------------------
  // 5. Confetti Physics Generator
  // ----------------------------------------------------
  function fireConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const colors = ['#c59b27', '#ffd700', '#71352b', '#e5c365', '#9a4a3c', '#ffffff'];

    for (let i = 0; i < 90; i++) {
      particles.push({
        x: canvas.width / 2 + (Math.random() - 0.5) * 180,
        y: canvas.height * 0.45,
        vx: (Math.random() - 0.5) * 12,
        vy: -Math.random() * 14 - 4,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rSpeed: (Math.random() - 0.5) * 10,
        gravity: 0.35,
        alpha: 1
      });
    }

    let animationFrame;
    function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;

      particles.forEach(p => {
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rSpeed;
        p.alpha -= 0.007;

        if (p.alpha > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
        }
      });

      if (alive) {
        animationFrame = requestAnimationFrame(render);
      } else {
        cancelAnimationFrame(animationFrame);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    render();
  }

  // ----------------------------------------------------
  // 6. Live Real-time Countdown Timer
  // ----------------------------------------------------
  function initCountdown() {
    // Target: Shukrana Event on Saturday 26th December 2026, 8:30 PM IST (UTC+5:30)
    const weddingDate = new Date('2026-12-26T20:30:00+05:30').getTime();

    function update() {
      const now = new Date().getTime();
      const distance = weddingDate - now;

      if (distance < 0) {
        document.getElementById('days').textContent = '00';
        document.getElementById('hours').textContent = '00';
        document.getElementById('minutes').textContent = '00';
        document.getElementById('seconds').textContent = '00';
        return;
      }

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      document.getElementById('days').textContent = String(days).padStart(2, '0');
      document.getElementById('hours').textContent = String(hours).padStart(2, '0');
      document.getElementById('minutes').textContent = String(minutes).padStart(2, '0');
      document.getElementById('seconds').textContent = String(seconds).padStart(2, '0');
    }

    update();
    setInterval(update, 1000);
  }

  // ----------------------------------------------------
  // 7. Add to Calendar (.ics Generator & Google Calendar)
  // ----------------------------------------------------
  function generateICS() {
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Shaik Uzma Fathima & Syed Asad Hussain//Wedding Invitation//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'SUMMARY:Shaik Uzma Fathima & Syed Asad Hussain - Shukrana',
      'DESCRIPTION:Auspicious Shukrana ceremony at PDR Function Hall, Chittoor Road, Rayachoty.',
      'LOCATION:PDR Function Hall, Chittoor Road, Rayachoty, Andhra Pradesh',
      'DTSTART:20261226T150000Z',
      'DTEND:20261226T180000Z',
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'SUMMARY:Shaik Uzma Fathima & Syed Asad Hussain - Mehfil-E-Nikah',
      'DESCRIPTION:Auspicious Nikah at Masjid E Chunna, followed by lunch at PDR Function Hall, Rayachoty.',
      'LOCATION:Masjid E Chunna, Rayachoty, Andhra Pradesh',
      'DTSTART:20261227T053000Z',
      'DTEND:20261227T100000Z',
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'SUMMARY:Shaik Uzma Fathima & Syed Asad Hussain - Walima Reception',
      'DESCRIPTION:Auspicious Walima Reception at Ameen Memorial Hall, Kadapa.',
      'LOCATION:Ameen Memorial Hall, Kadapa, Andhra Pradesh',
      'DTSTART:20261228T073000Z',
      'DTEND:20261228T120000Z',
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute('download', 'Uzma_Asad_Wedding_Invitation.ics');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  if (addToCalendarBtn) {
    addToCalendarBtn.addEventListener('click', generateICS);
  }

  // ----------------------------------------------------
  // 8. Physical Card Modal Lightbox
  // ----------------------------------------------------
  if (viewCardBtn && cardModal && modalCloseBtn) {
    viewCardBtn.addEventListener('click', () => {
      cardModal.classList.add('active');
    });

    modalCloseBtn.addEventListener('click', () => {
      cardModal.classList.remove('active');
    });

    cardModal.addEventListener('click', (e) => {
      if (e.target === cardModal) {
        cardModal.classList.remove('active');
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && cardModal.classList.contains('active')) {
        cardModal.classList.remove('active');
      }
    });
  }

  // ----------------------------------------------------
  // 9. Interactive RSVP via WhatsApp / SMS (Direct to 7989269449)
  // ----------------------------------------------------
  if (rsvpForm) {
    rsvpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('guest-name').value.trim();
      const status = document.querySelector('input[name="attendance"]:checked').value;
      const count = document.getElementById('guest-count').value;
      const message = document.getElementById('guest-message').value.trim();

      if (!name) return;

      const attendanceText = status === 'attending' 
        ? (currentLang === 'ur' ? 'خوشی سے شرکت فرما رہے ہیں (Joyfully Attending)' : 'Joyfully Attending')
        : (currentLang === 'ur' ? 'معذرت (Regretfully Cannot)' : 'Regretfully Cannot');

      const guestText = count === '1' ? '1 Guest' : `${count} Guests`;
      const duaText = message || (status === 'attending' ? "Looking forward to celebrating with you!" : "Sending our best wishes and heartfelt prayers!");

      const targetPhone = '917989269449';
      
      const rsvpText = `*WEDDING RSVP - UZMA & ASAD*\n\n` +
        `👤 *Name:* ${name}\n` +
        `✅ *Status:* ${attendanceText}\n` +
        `👨‍👩‍👧‍👦 *Guests:* ${guestText}\n` +
        `✉️ *Wishes & Duas:* ${duaText}\n\n` +
        `_Sent from Digital Wedding Invitation_`;

      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      const waUrl = isMobile 
        ? `whatsapp://send?phone=${targetPhone}&text=${encodeURIComponent(rsvpText)}`
        : `https://api.whatsapp.com/send?phone=${targetPhone}&text=${encodeURIComponent(rsvpText)}`;

      // Open WhatsApp to 7989269449
      window.open(waUrl, '_blank');

      alert(currentLang === 'ur' 
        ? 'شکریہ! آپ کو واٹس ایپ پر منتقل کیا جا رہا ہے تاکہ آپ کی شرکت کی تصدیق اور دعائیں 7989269449 پر موصول ہو سکیں۔' 
        : 'Thank you! Redirecting to WhatsApp to send your RSVP and wishes to 7989269449...');
      
      rsvpForm.reset();
    });
  }

  // ----------------------------------------------------
  // 10. Quick Wish Preset Pills
  // ----------------------------------------------------
  document.querySelectorAll('.quick-wish-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      const text = pill.getAttribute('data-text');
      const msgArea = document.getElementById('guest-message');
      if (msgArea && text) {
        msgArea.value = text;
        msgArea.focus();
      }
    });
  });

  // ----------------------------------------------------
  // 11. WhatsApp Share Link
  // ----------------------------------------------------
  function updateWhatsAppLink() {
    if (!whatsappShareBtn) return;
    const msg = currentLang === 'ur' 
      ? encodeURIComponent("عزاد کی شادی کا دعوت نامہ\n" + window.location.href)
      : encodeURIComponent("Wedding Invitation of Uzad's Marriage\n" + window.location.href);

    whatsappShareBtn.href = `https://api.whatsapp.com/send?text=${msg}`;
  }

  // ----------------------------------------------------
  // 12. Elegant Minimal Falling Rose Petals (Subtle & Authentic)
  // ----------------------------------------------------
  function initRosePetals() {
    const canvas = document.getElementById('rose-petals-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    window.addEventListener('resize', () => {
      width = (canvas.width = window.innerWidth);
      height = (canvas.height = window.innerHeight);
    });

    const rosePalette = [
      { color: '#881337', light: '#e11d48', dark: '#310409' }, // Velvet Royal Red
      { color: '#9f1239', light: '#f43f5e', dark: '#4c0519' }, // Deep Crimson
      { color: '#991b1b', light: '#dc2626', dark: '#450a0a' }, // Rich Burgundy Rose
      { color: '#7f1d1d', light: '#b91c1c', dark: '#360707' }  // Dark Rose Wine
    ];

    const PETAL_COUNT = 8; // Minimal, subtle, and non-cluttered count
    const petals = [];

    class Petal {
      constructor() {
        this.reset(true);
      }

      reset(initial = false) {
        this.x = Math.random() * width;
        this.y = initial ? Math.random() * height : -30;
        this.size = Math.random() * 5 + 10; // Authentic 10px to 15px petal size
        this.speedY = Math.random() * 0.7 + 0.5;
        this.speedX = Math.random() * 0.4 - 0.2;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.015;
        this.oscillation = Math.random() * Math.PI * 2;
        this.oscillationSpeed = Math.random() * 0.018 + 0.008;
        this.scaleX = Math.random() * 0.5 + 0.5;
        this.scaleXSpeed = (Math.random() - 0.5) * 0.01;
        
        const theme = rosePalette[Math.floor(Math.random() * rosePalette.length)];
        this.color = theme.color;
        this.colorLight = theme.light;
        this.colorDark = theme.dark;
        this.opacity = Math.random() * 0.25 + 0.65;
      }

      update() {
        this.y += this.speedY;
        this.oscillation += this.oscillationSpeed;
        this.x += this.speedX + Math.sin(this.oscillation) * 0.35;
        this.rotation += this.rotationSpeed;
        this.scaleX += this.scaleXSpeed;

        if (this.scaleX > 1 || this.scaleX < 0.2) {
          this.scaleXSpeed = -this.scaleXSpeed;
        }

        if (this.y > height + 30) {
          this.reset(false);
        }
      }

      draw(gAlpha) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.scale(this.scaleX, 1);
        ctx.globalAlpha = this.opacity * gAlpha;

        const r = this.size;

        // Authentic Organic Teardrop Rose Petal Shape
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.bezierCurveTo(-r * 0.85, -r * 0.75, -r * 1.05, r * 0.25, 0, r);
        ctx.bezierCurveTo(r * 1.05, r * 0.25, r * 0.85, -r * 0.75, 0, -r);
        ctx.closePath();

        // Velvet Radial Gradient Shading
        const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.3, r * 0.1, 0, 0, r * 1.2);
        grad.addColorStop(0, this.colorLight);
        grad.addColorStop(0.55, this.color);
        grad.addColorStop(1, this.colorDark);

        ctx.fillStyle = grad;
        ctx.fill();

        // Subtle Petal Highlight Vein
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.65);
        ctx.quadraticCurveTo(r * 0.08, 0, 0, r * 0.65);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        ctx.restore();
      }
    }

    for (let i = 0; i < PETAL_COUNT; i++) {
      petals.push(new Petal());
    }

    function animate() {
      const now = Date.now();
      // 10-second cycling timeline (8.5s active float, 1.5s gentle transition)
      const cycleTime = now % 10000;
      let gAlpha = 1;

      if (cycleTime < 1000) {
        gAlpha = cycleTime / 1000;
      } else if (cycleTime > 8500) {
        gAlpha = (10000 - cycleTime) / 1500;
      }

      ctx.clearRect(0, 0, width, height);

      if (gAlpha > 0.005) {
        petals.forEach(p => {
          p.update();
          p.draw(gAlpha);
        });
      }

      requestAnimationFrame(animate);
    }

    animate();
  }

  // ----------------------------------------------------
  // Initialization
  // ----------------------------------------------------
  setLanguage(currentLang);
  initScratchCard();
  initCountdown();
  initRosePetals();
  updateWhatsAppLink();
});

