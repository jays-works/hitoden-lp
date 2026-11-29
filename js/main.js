/**
 * 有限会社一杉電気工事 LP メインスクリプト
 * - SPハンバーガーナビゲーション制御
 * - FAQアコーディオン制御
 * - スクロール連動フェードイン表示（prefers-reduced-motion対応）
 * - お問い合わせフォーム検証＆確認用モック送信
 * - プライバシーポリシーモーダル・ページトップへ戻るボタン制御
 */

(() => {
  'use strict';

  // JS有効環境であることをルート要素に付与（CSS側のプログレッシブエンハンスメント用）
  document.documentElement.classList.add('js-enabled');

  /**
   * ナビゲーション・ヘッダー制御を初期化する
   */
  function initNavigation() {
    const header = document.querySelector('.site-header');
    const toggleBtn = document.getElementById('menuToggle');
    const drawer = document.getElementById('mobileDrawer');

    if (header) {
      const updateHeaderScroll = () => {
        header.classList.toggle('is-scrolled', window.scrollY > 12);
      };
      updateHeaderScroll();
      window.addEventListener('scroll', updateHeaderScroll, { passive: true });
    }

    if (!toggleBtn || !drawer) return;

    const closeDrawer = ({ restoreFocus = false } = {}) => {
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.setAttribute('aria-label', 'メニューを開く');
      drawer.hidden = true;
      document.body.classList.remove('is-menu-open');
      if (restoreFocus) {
        toggleBtn.focus();
      }
    };

    const openDrawer = () => {
      toggleBtn.setAttribute('aria-expanded', 'true');
      toggleBtn.setAttribute('aria-label', 'メニューを閉じる');
      drawer.hidden = false;
      document.body.classList.add('is-menu-open');
    };

    toggleBtn.addEventListener('click', () => {
      const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
      if (isExpanded) {
        closeDrawer();
      } else {
        openDrawer();
      }
    });

    // ドロワー内のリンク選択時に自動で閉じる
    drawer.querySelectorAll('.mobile-nav-link').forEach((link) => {
      link.addEventListener('click', () => closeDrawer());
    });

    // Escapeキーでドロワーを閉じる
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !drawer.hidden) {
        closeDrawer({ restoreFocus: true });
      }
    });

    // デスクトップ幅へ広がった場合は開いた状態をリセットする
    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    const handleViewportChange = (e) => {
      if (e.matches && !drawer.hidden) {
        closeDrawer();
      }
    };
    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', handleViewportChange);
    }
  }

  /**
   * FAQアコーディオンを初期化する
   */
  function initAccordion() {
    const triggers = document.querySelectorAll('.faq-trigger');
    triggers.forEach((trigger) => {
      const panelId = trigger.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;

      trigger.addEventListener('click', () => {
        const isOpen = trigger.getAttribute('aria-expanded') === 'true';
        trigger.setAttribute('aria-expanded', String(!isOpen));
        panel.hidden = isOpen;
      });
    });
  }

  /**
   * スクロール連動フェードインを初期化する
   */
  function initScrollReveal() {
    const targets = document.querySelectorAll('.reveal');
    if (targets.length === 0) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: '0px 0px -60px 0px',
        threshold: 0.08,
      }
    );

    targets.forEach((el) => observer.observe(el));
  }

  /**
   * お問い合わせフォームの送信処理（確認用モック実装）
   * 本番公開時は、この関数内を fetch() によるバックエンドAPIまたは外部フォームサービス送信に差し替える。
   *
   * @param {Record<string, string>} payload 送信データ
   * @returns {Promise<{ ok: boolean }>} 送信結果
   */
  async function submitFormData(payload) {
    // 確認用モックのため短い待機のみ行い、ネットワーク送信は実行しない
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    void payload;
    return { ok: true };
  }

  /**
   * お問い合わせフォームのバリデーションと送信制御を初期化する
   */
  function initContactForm() {
    const form = document.getElementById('contactForm');
    const successPanel = document.getElementById('formSuccess');
    const summaryList = document.getElementById('formSuccessSummary');
    const resetBtn = document.getElementById('resetFormBtn');
    const submitBtn = document.getElementById('submitBtn');

    if (!form || !successPanel || !summaryList || !submitBtn) return;

    // フィールドごとの検証ルール定義
    const validators = {
      category(el) {
        return el.value.trim() ? '' : 'ご相談内容の種別を選択してください。';
      },
      name(el) {
        return el.value.trim() ? '' : 'お名前を入力してください。';
      },
      tel(el) {
        const value = el.value.trim();
        if (!value) return '電話番号を入力してください。';
        const digitsOnly = value.replace(/[\s\-()＋+]/g, '');
        if (!/^\d{10,11}$/.test(digitsOnly)) {
          return '電話番号は10〜11桁の数字（ハイフン可）で入力してください。';
        }
        return '';
      },
      email(el) {
        const value = el.value.trim();
        if (!value) return 'メールアドレスを入力してください。';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          return 'メールアドレスの形式が正しくありません。';
        }
        return '';
      },
      message(el) {
        const value = el.value.trim();
        if (!value) return 'ご相談内容の詳細を入力してください。';
        if (value.length < 5) return 'ご相談内容を5文字以上で入力してください。';
        return '';
      },
      privacy(el) {
        return el.checked ? '' : 'プライバシーポリシーへの同意が必要です。';
      },
    };

    const setFieldError = (fieldName, errorMessage) => {
      const input = form.elements.namedItem(fieldName);
      const errorEl = document.getElementById(`error-${fieldName}`);
      if (input instanceof HTMLElement) {
        input.classList.toggle('is-invalid', Boolean(errorMessage));
        input.setAttribute('aria-invalid', errorMessage ? 'true' : 'false');
      }
      if (errorEl) {
        errorEl.textContent = errorMessage;
      }
    };

    const validateField = (fieldName) => {
      const validator = validators[fieldName];
      const input = form.elements.namedItem(fieldName);
      if (!validator || !(input instanceof HTMLElement)) return true;
      const errorMessage = validator(input);
      setFieldError(fieldName, errorMessage);
      return !errorMessage;
    };

    // 入力中・フォーカス離脱時のフィードバック
    Object.keys(validators).forEach((fieldName) => {
      const input = form.elements.namedItem(fieldName);
      if (!(input instanceof HTMLElement)) return;
      const eventName = input.tagName === 'SELECT' || input.type === 'checkbox' ? 'change' : 'blur';
      input.addEventListener(eventName, () => validateField(fieldName));
      if (eventName === 'blur') {
        input.addEventListener('input', () => {
          if (input.classList.contains('is-invalid')) {
            validateField(fieldName);
          }
        });
      }
    });

    // 送信完了サマリーをXSS安全なDOM操作で描画する
    const renderSummary = (payload) => {
      summaryList.textContent = '';
      const rows = [
        ['ご相談種別', payload.category],
        ['お名前', payload.kana ? `${payload.name}（${payload.kana}）` : payload.name],
        ['電話番号', payload.tel],
        ['メールアドレス', payload.email],
        ['ご住所・エリア', payload.area || '未入力'],
        ['ご相談内容', payload.message],
      ];

      rows.forEach(([label, value]) => {
        const dt = document.createElement('dt');
        dt.textContent = label;
        const dd = document.createElement('dd');
        dd.textContent = value;
        summaryList.appendChild(dt);
        summaryList.appendChild(dd);
      });
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      let firstInvalidField = null;
      let isFormValid = true;

      Object.keys(validators).forEach((fieldName) => {
        const valid = validateField(fieldName);
        if (!valid) {
          isFormValid = false;
          if (!firstInvalidField) {
            firstInvalidField = form.elements.namedItem(fieldName);
          }
        }
      });

      if (!isFormValid) {
        if (firstInvalidField instanceof HTMLElement) {
          firstInvalidField.focus();
        }
        return;
      }

      const payload = {
        category: form.elements.namedItem('category').value.trim(),
        name: form.elements.namedItem('name').value.trim(),
        kana: form.elements.namedItem('kana').value.trim(),
        tel: form.elements.namedItem('tel').value.trim(),
        email: form.elements.namedItem('email').value.trim(),
        area: form.elements.namedItem('area').value.trim(),
        message: form.elements.namedItem('message').value.trim(),
      };

      const defaultLabel = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = '送信処理中（デモ）...';

      try {
        const result = await submitFormData(payload);
        if (result.ok) {
          renderSummary(payload);
          form.hidden = true;
          successPanel.hidden = false;
          successPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = defaultLabel;
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        form.reset();
        Object.keys(validators).forEach((fieldName) => setFieldError(fieldName, ''));
        successPanel.hidden = true;
        form.hidden = false;
      });
    }
  }

  /**
   * プライバシーポリシーモーダル制御を初期化する
   */
  function initPrivacyModal() {
    const modal = document.getElementById('privacyModal');
    const openTriggers = [
      document.getElementById('openPrivacyFromForm'),
      document.getElementById('openPrivacyFromFooter'),
    ].filter(Boolean);
    const closeTriggers = [
      document.getElementById('closePrivacyModal'),
      document.getElementById('confirmPrivacyModal'),
    ].filter(Boolean);

    if (!modal || typeof modal.showModal !== 'function') return;

    openTriggers.forEach((btn) => {
      btn.addEventListener('click', () => modal.showModal());
    });

    closeTriggers.forEach((btn) => {
      btn.addEventListener('click', () => modal.close());
    });

    // ダイアログ外側（バックドロップ）クリックで閉じる
    modal.addEventListener('click', (event) => {
      const rect = modal.getBoundingClientRect();
      const isOutside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;
      if (isOutside) {
        modal.close();
      }
    });
  }

  /**
   * ページトップへ戻るボタンを初期化する
   */
  function initBackToTop() {
    const btn = document.getElementById('backToTop');
    if (!btn) return;

    const toggleVisibility = () => {
      btn.hidden = window.scrollY < 420;
    };
    toggleVisibility();
    window.addEventListener('scroll', toggleVisibility, { passive: true });

    btn.addEventListener('click', () => {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initAccordion();
    initScrollReveal();
    initContactForm();
    initPrivacyModal();
    initBackToTop();
  });
})();
