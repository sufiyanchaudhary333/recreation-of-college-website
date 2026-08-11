document.addEventListener('DOMContentLoaded', () => {

  // ===== PRELOADER =====
  window.addEventListener('load', () => {
    const preloader = document.getElementById('preloader');
    if (preloader) preloader.classList.add('hidden');
  });

  // ===== NAVBAR SCROLL =====
  const navbar = document.querySelector('.navbar');
  const backToTop = document.querySelector('.back-to-top');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 100) {
      navbar?.classList.add('scrolled');
      backToTop?.classList.add('visible');
    } else {
      navbar?.classList.remove('scrolled');
      backToTop?.classList.remove('visible');
    }
  });

  // ===== TYPING ANIMATION =====
  const typingElement = document.querySelector('.typing-text');
  if (typingElement) {
    const phrases = [
      'Committed to excellence in education',
      'Building future leaders since 1986',
      'Where dreams take flight',
      'Nurturing minds, shaping futures'
    ];
    let phraseIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    const cursor = typingElement.querySelector('.cursor');

    function typeEffect() {
      const currentPhrase = phrases[phraseIndex];
      if (isDeleting) {
        typingElement.textContent = currentPhrase.substring(0, charIndex - 1);
        charIndex--;
      } else {
        typingElement.textContent = currentPhrase.substring(0, charIndex + 1);
        charIndex++;
      }
      if (cursor) typingElement.appendChild(cursor);

      if (!isDeleting && charIndex === currentPhrase.length) {
        isDeleting = true;
        setTimeout(typeEffect, 2000);
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
        setTimeout(typeEffect, 500);
      } else {
        setTimeout(typeEffect, isDeleting ? 50 : 100);
      }
    }
    typeEffect();
  }

  // ===== SCROLL REVEAL =====
  const revealElements = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale, .animate-card');

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  revealElements.forEach(el => revealObserver.observe(el));

  // ===== STATS COUNTER =====
  const statNumbers = document.querySelectorAll('.stat-number');
  if (statNumbers.length > 0) {
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const target = parseInt(el.getAttribute('data-target'));
          const suffix = el.querySelector('.suffix')?.textContent || '';
          let current = 0;
          const increment = target / 60;
          const counter = setInterval(() => {
            current += increment;
            if (current >= target) {
              el.innerHTML = target.toLocaleString() + suffix;
              clearInterval(counter);
            } else {
              el.innerHTML = Math.floor(current).toLocaleString() + suffix;
            }
          }, 25);
          counterObserver.unobserve(el);
        }
      });
    }, { threshold: 0.5 });
    statNumbers.forEach(el => counterObserver.observe(el));
  }

  // ===== SMOOTH SCROLL FOR ANCHOR LINKS =====
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href === '#') return;
      e.preventDefault();
      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // ===== BACK TO TOP =====
  backToTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ===== NAVBAR ACTIVE LINK =====
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-link').forEach(link => {
    const linkPage = link.getAttribute('href');
    if (linkPage === currentPage) {
      link.classList.add('active');
    }
  });

  // ===== COURSES MENU ACTIVE LINK =====
  const coursePages = [
    'pre-school-education.html',
    'high-school.html',
    'junior-college-science.html',
    'junior-college-commerce.html',
    'junior-college-arts.html',
    'degree-college.html',
    'vocational-courses.html',
    'computer-courses.html'
  ];
  if (coursePages.includes(currentPage)) {
    document.querySelector('.nav-link.dropdown-toggle')?.classList.add('active');
    document.querySelectorAll('.dropdown-item').forEach(link => {
      const href = link.getAttribute('href') || '';
      if (href.split('/').pop() === currentPage) {
        link.classList.add('active');
      }
    });
  }

  // ===== FORM DELIVERY (local Node server, or FormSubmit fallback on static hosts) =====
  const FORM_SUBMIT_ENDPOINT = 'https://formsubmit.co/ajax/chaudharysufiyan27@gmail.com';
  const IS_LOCAL = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);

  async function sendForm(payload, fallbackSubject) {
    if (IS_LOCAL) {
      const url = payload.feedback ? '/api/feedback' : '/api/contact';
      const body = payload.feedback
        ? { rating: payload.rating, message: payload.feedback }
        : payload;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok && data.success === true, message: data.message || '' };
    }
    const res = await fetch(FORM_SUBMIT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        name: payload.name || 'Website visitor',
        email: payload.email || '',
        phone: payload.phone || '',
        subject: payload.subject || fallbackSubject,
        message: (payload.feedback ? 'Rating: ' + payload.rating + '/5\n\n' : '') + (payload.feedback || payload.message || ''),
        _subject: payload.feedback
          ? '[Website Feedback] ' + payload.rating + '/5 stars'
          : '[Website Contact] ' + (payload.subject || fallbackSubject),
        _template: 'table',
        _captcha: 'false'
      })
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && String(data.success).toLowerCase() === 'true', message: data.message || '' };
  }

  // ===== CONTACT FORM (SMTP) =====
  const contactForm = document.getElementById('contactForm');
  const contactFormStatus = document.getElementById('contactFormStatus');
  contactForm?.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (this.dataset.sending === 'true') return;

    const btn = this.querySelector('.btn-primary-custom');
    const originalText = btn.textContent;
    const nameEl = document.getElementById('name');
    const emailEl = document.getElementById('email');
    const phoneEl = document.getElementById('phone');
    const subjectEl = document.getElementById('subject');
    const messageEl = document.getElementById('message');

    if (contactFormStatus) {
      contactFormStatus.className = 'form-status';
      contactFormStatus.textContent = '';
    }

    btn.textContent = 'Sending...';
    btn.disabled = true;
    this.dataset.sending = 'true';

    const payload = {
      name: nameEl ? nameEl.value.trim() : '',
      email: emailEl ? emailEl.value.trim() : '',
      phone: phoneEl ? phoneEl.value.trim() : '',
      subject: subjectEl ? subjectEl.value : '',
      message: messageEl ? messageEl.value.trim() : ''
    };

    try {
      const result = await sendForm(payload, 'General Query');
      if (result.ok) {
        btn.textContent = 'Message Sent!';
        btn.style.background = '#28a745';
        if (contactFormStatus) {
          contactFormStatus.className = 'form-status success';
          contactFormStatus.textContent = result.message || 'Your message has been sent successfully.';
        }
        this.reset();
      } else {
        btn.textContent = 'Error! Try Again';
        btn.style.background = '#dc3545';
        if (contactFormStatus) {
          contactFormStatus.className = 'form-status error';
          contactFormStatus.textContent = result.message || 'Sorry, we could not send your message. Please try again.';
        }
      }
    } catch (err) {
      btn.textContent = 'Error! Try Again';
      btn.style.background = '#dc3545';
      if (contactFormStatus) {
        contactFormStatus.className = 'form-status error';
        contactFormStatus.textContent = 'Sorry, we could not send your message. Please check your connection and try again.';
      }
    }

    setTimeout(() => {
      btn.textContent = originalText;
      btn.style.background = '';
      btn.disabled = false;
      delete this.dataset.sending;
    }, 3000);
  });

  // ===== FORMS FLOATING LABEL EFFECT =====
  document.querySelectorAll('.form-floating-animate').forEach((form, index) => {
    form.style.animationDelay = `${index * 0.1}s`;
  });

  // ===== PARALLAX ON SCROLL =====
  const parallaxElements = document.querySelectorAll('.parallax');
  window.addEventListener('scroll', () => {
    parallaxElements.forEach(el => {
      const speed = el.getAttribute('data-speed') || 0.5;
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        const yPos = (rect.top * speed) / 10;
        el.style.backgroundPositionY = `${yPos}px`;
      }
    });
  });

  // ===== CARD STAGGER ANIMATION =====
  const cardRows = document.querySelectorAll('.card-row');
  cardRows.forEach(row => {
    const cards = row.querySelectorAll('.animate-card');
    cards.forEach((card, i) => {
      card.style.transitionDelay = `${i * 0.1}s`;
    });
  });

  // ===== FLIP CARD TAP (TOUCH DEVICES) =====
  if (window.matchMedia('(hover: none)').matches) {
    document.querySelectorAll('.flip-card').forEach(card => {
      card.addEventListener('click', () => {
        const inner = card.querySelector('.flip-card-inner');
        inner?.classList.toggle('flipped');
      });
    });
  }

  // ===== COUNTER ANIMATION FOR SERVICE CARDS =====
  const serviceCards = document.querySelectorAll('.service-card');
  serviceCards.forEach((card, i) => {
    card.style.setProperty('--card-index', i);
  });

  // ===== GALLERY LIGHTBOX =====
  const galleryCards = document.querySelectorAll('.gallery-card');
  galleryCards.forEach(card => {
    card.addEventListener('click', function () {
      const img = this.querySelector('img');
      if (img) {
        const src = img.getAttribute('src');
        const overlay = document.createElement('div');
        overlay.className = 'lightbox-overlay';
        overlay.innerHTML = `
          <div class="lightbox-content">
            <img src="${src}" alt="Gallery Image">
            <button class="lightbox-close">&times;</button>
          </div>
        `;
        document.body.appendChild(overlay);
        overlay.style.cssText = `
          position: fixed; inset: 0; background: rgba(0,0,0,0.9);
          display: flex; align-items: center; justify-content: center;
          z-index: 99999; animation: fadeIn 0.3s ease;
        `;
        overlay.querySelector('.lightbox-content').style.cssText = `
          max-width: 90%; max-height: 90%;
        `;
        overlay.querySelector('.lightbox-content img').style.cssText = `
          max-width: 100%; max-height: 85vh; border-radius: 8px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.5);
        `;
        overlay.querySelector('.lightbox-close').style.cssText = `
          position: fixed; top: 30px; right: 40px; font-size: 3rem;
          color: white; background: none; border: none; cursor: pointer;
          transition: 0.3s;
        `;
        overlay.addEventListener('click', function (e) {
          if (e.target === overlay || e.target.classList.contains('lightbox-close')) {
            overlay.remove();
          }
        });
        document.addEventListener('keydown', function esc(e) {
          if (e.key === 'Escape') { overlay.remove(); document.removeEventListener('keydown', esc); }
        });
      }
    });
  });

  // ===== NAV COLLAPSE AUTO-CLOSE ON CLICK =====
  const navLinks = document.querySelectorAll('.nav-link:not(.dropdown-toggle), .dropdown-item');
  const navCollapse = document.querySelector('.navbar-collapse');
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      if (navCollapse?.classList.contains('show')) {
        const toggler = document.querySelector('.navbar-toggler');
        toggler?.click();
      }
    });
  });

  // ===== ACTIVE NAV LINK HIGHLIGHT ON SCROLL =====
  const sections = document.querySelectorAll('section[id]');
  if (sections.length > 0) {
    window.addEventListener('scroll', () => {
      let current = '';
      sections.forEach(section => {
        const sectionTop = section.offsetTop - 200;
        if (window.scrollY >= sectionTop) {
          current = section.getAttribute('id');
        }
      });
      document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === '#' + current) {
          link.classList.add('active');
        }
      });
    });
  }

  // ===== STAR RATING =====
  const ratingStars = document.querySelectorAll('.rating i');
  let currentRating = 0;
  ratingStars.forEach(star => {
    star.addEventListener('mouseenter', function () {
      const val = parseInt(this.getAttribute('data-rate'));
      ratingStars.forEach(s => {
        const sv = parseInt(s.getAttribute('data-rate'));
        s.className = sv <= val ? 'fas fa-star' : 'far fa-star';
      });
    });
    star.addEventListener('mouseleave', function () {
      ratingStars.forEach(s => {
        const sv = parseInt(s.getAttribute('data-rate'));
        s.className = sv <= currentRating ? 'fas fa-star' : 'far fa-star';
      });
    });
    star.addEventListener('click', function () {
      currentRating = parseInt(this.getAttribute('data-rate'));
    });
  });

  // ===== FEEDBACK FORM (SMTP) =====
  const feedbackForm = document.getElementById('feedbackForm');
  const feedbackFormStatus = document.getElementById('feedbackFormStatus');
  feedbackForm?.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (this.dataset.sending === 'true') return;

    const btn = this.querySelector('.btn-primary-custom');
    const originalText = btn.textContent;
    const messageEl = this.querySelector('textarea');

    if (feedbackFormStatus) {
      feedbackFormStatus.className = 'form-status';
      feedbackFormStatus.textContent = '';
    }

    if (currentRating < 1) {
      if (feedbackFormStatus) {
        feedbackFormStatus.className = 'form-status error';
        feedbackFormStatus.textContent = 'Please select a star rating.';
      }
      return;
    }
    const feedbackMsg = messageEl ? messageEl.value.trim() : '';
    if (!feedbackMsg) {
      if (feedbackFormStatus) {
        feedbackFormStatus.className = 'form-status error';
        feedbackFormStatus.textContent = 'Please write your feedback.';
      }
      return;
    }

    btn.textContent = 'Sending...';
    btn.disabled = true;
    this.dataset.sending = 'true';

    try {
      const result = await sendForm({ feedback: feedbackMsg, rating: currentRating }, 'Website Feedback');
      if (result.ok) {
        btn.textContent = 'Thank You!';
        btn.style.background = '#28a745';
        if (feedbackFormStatus) {
          feedbackFormStatus.className = 'form-status success';
          feedbackFormStatus.textContent = result.message || 'Thank you for your feedback!';
        }
        this.reset();
        currentRating = 0;
        ratingStars.forEach(s => s.className = 'far fa-star');
      } else {
        btn.textContent = 'Error! Try Again';
        btn.style.background = '#dc3545';
        if (feedbackFormStatus) {
          feedbackFormStatus.className = 'form-status error';
          feedbackFormStatus.textContent = result.message || 'Sorry, we could not send your feedback. Please try again.';
        }
      }
    } catch (err) {
      btn.textContent = 'Error! Try Again';
      btn.style.background = '#dc3545';
      if (feedbackFormStatus) {
        feedbackFormStatus.className = 'form-status error';
        feedbackFormStatus.textContent = 'Sorry, we could not send your feedback. Please check your connection and try again.';
      }
    }

    setTimeout(() => {
      btn.textContent = originalText;
      btn.style.background = '';
      btn.disabled = false;
      this.dataset.sending = 'false';
    }, 4000);
  });

  // ===== PARTICLE GENERATOR FOR HERO =====
  const heroParticles = document.querySelector('.hero-particles');
  if (heroParticles) {
    for (let i = 0; i < 30; i++) {
      const span = document.createElement('span');
      const size = Math.random() * 4 + 2;
      span.style.cssText = `
        left: ${Math.random() * 100}%;
        top: ${Math.random() * 100 + 20}%;
        width: ${size}px;
        height: ${size}px;
        animation-delay: ${Math.random() * 8}s;
        animation-duration: ${Math.random() * 6 + 6}s;
      `;
      heroParticles.appendChild(span);
    }
  }
});

// ===== ADDITIONAL KEYFRAME FOR LIGHTBOX =====
const style = document.createElement('style');
style.textContent = `
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  .lightbox-overlay { animation: fadeIn 0.3s ease; }
`;
document.head.appendChild(style);
