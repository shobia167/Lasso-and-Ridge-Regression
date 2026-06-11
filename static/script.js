(function () {
    'use strict';

    /* ─── STATE ─── */

    const state = {
        selectedModel: null,
        prediction: null,
        isLoading: false,
    };

    /* ─── DOM REFS ─── */

    const $ = (sel, ctx) => (ctx || document).querySelector(sel);
    const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

    const modelCards = $$('.model-card');
    const tvInput = $('#tv');
    const radioInput = $('#radio');
    const newspaperInput = $('#newspaper');
    const predictBtn = $('#predictBtn');
    const resultSection = $('#resultSection');
    const resultModel = $('#resultModel');
    const resultNumber = $('#resultNumber');
    const statusDot = $('#statusDot');
    const statusText = $('#statusText');

    /* ─── NAVBAR SCROLL ─── */

    const navbar = $('.navbar');
    let lastScroll = 0;

    function handleNavScroll() {
        const scrollY = window.scrollY;
        if (scrollY > 20) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
        lastScroll = scrollY;
    }

    window.addEventListener('scroll', handleNavScroll, { passive: true });

    /* ─── SCROLL ANIMATIONS ─── */

    function initScrollAnimations() {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
        );

        $$('.fade-up').forEach((el) => observer.observe(el));
    }

    initScrollAnimations();

    /* ─── MODEL SELECTION ─── */

    function selectModel(card) {
        modelCards.forEach((c) => c.setAttribute('data-selected', 'false'));
        card.setAttribute('data-selected', 'true');
        state.selectedModel = card.getAttribute('data-model');
        updatePredictButton();
    }

    modelCards.forEach((card) => {
        card.addEventListener('click', function () {
            selectModel(this);
        });
    });

    /* ─── INPUT VALIDATION ─── */

    function getInputValues() {
        const tv = parseFloat(tvInput.value);
        const radio = parseFloat(radioInput.value);
        const newspaper = parseFloat(newspaperInput.value);
        return { tv, radio, newspaper };
    }

    function areInputsValid() {
        const { tv, radio, newspaper } = getInputValues();
        return (
            !isNaN(tv) && tv >= 0 &&
            !isNaN(radio) && radio >= 0 &&
            !isNaN(newspaper) && newspaper >= 0
        );
    }

    function updatePredictButton() {
        const valid = areInputsValid() && state.selectedModel !== null;
        predictBtn.disabled = !valid || state.isLoading;
    }

    [tvInput, radioInput, newspaperInput].forEach((input) => {
        input.addEventListener('input', updatePredictButton);
    });

    /* ─── PREDICTION ─── */

    function animateNumber(element, target) {
        const formatted = target.toFixed(2);
        element.textContent = formatted;
        element.classList.remove('animate-in');
        void element.offsetWidth;
        element.classList.add('animate-in');
    }

    function setLoading(isLoading) {
        state.isLoading = isLoading;
        predictBtn.classList.toggle('loading', isLoading);
        predictBtn.disabled = isLoading || !areInputsValid() || state.selectedModel === null;
        if (isLoading) {
            predictBtn.querySelector('.btn-text').textContent = 'Predicting...';
        } else {
            predictBtn.querySelector('.btn-text').textContent = 'Generate Prediction';
        }
    }

    async function handlePrediction() {
        if (state.isLoading) return;
        if (!state.selectedModel) return;
        if (!areInputsValid()) return;

        const { tv, radio, newspaper } = getInputValues();

        setLoading(true);

        try {
            const response = await fetch('/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: state.selectedModel,
                    tv: tv,
                    radio: radio,
                    newspaper: newspaper,
                }),
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || 'Prediction failed');
            }

            const data = await response.json();

            state.prediction = data.prediction;
            const modelDisplayName =
                data.model === 'Ridge Regression'
                    ? 'Ridge Regression'
                    : 'Lasso Regression';

            resultModel.textContent = modelDisplayName;
            animateNumber(resultNumber, data.prediction);
            statusDot.className = 'result-status-dot success';
            statusText.textContent = 'Prediction Complete';

            resultSection.classList.add('visible');
            resultSection.setAttribute('aria-hidden', 'false');

            resultSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch (err) {
            statusDot.className = 'result-status-dot';
            statusText.textContent = 'Error: ' + err.message;
            resultSection.classList.add('visible');
            resultSection.setAttribute('aria-hidden', 'false');
        } finally {
            setLoading(false);
            updatePredictButton();
        }
    }

    predictBtn.addEventListener('click', handlePrediction);

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            const active = document.activeElement;
            if (
                active === tvInput ||
                active === radioInput ||
                active === newspaperInput
            ) {
                e.preventDefault();
                handlePrediction();
            }
        }
    });

    /* ─── INIT ─── */

    updatePredictButton();
})();
