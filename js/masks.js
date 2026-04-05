// js/masks.js
// SABÔOR Form Masks & Validations Utility

document.addEventListener('DOMContentLoaded', () => {
    if (window.AppLog) window.AppLog.info('Initializing Form Masks (masks.js)');

    // ------------------------------------------------------------------------
    // Mask Functions
    // ------------------------------------------------------------------------

    const maskCPF = (value) => {
        return value
            .replace(/\D/g, '') // Remove tudo o que não é dígito
            .replace(/(\d{3})(\d)/, '$1.$2') // Coloca ponto entre o 3º e o 4º
            .replace(/(\d{3})(\d)/, '$1.$2') // Coloca ponto entre o 6º e o 7º
            .replace(/(\d{3})(\d{1,2})$/, '$1-$2') // Coloca hífen entre o 9º e o 10º
            .slice(0, 14); // Limita tamanho
    };

    const maskPhone = (value) => {
        return value
            .replace(/\D/g, '')
            .replace(/(\d{2})(\d)/, '($1) $2')
            .replace(/(\d{5})(\d{4})$/, '$1-$2')
            .slice(0, 15);
    };

    const maskCEP = (value) => {
        return value
            .replace(/\D/g, '')
            .replace(/(\d{5})(\d{1,3})$/, '$1-$2')
            .slice(0, 9);
    };

    const maskCardNumber = (value) => {
        return value
            .replace(/\D/g, '')
            .replace(/(\d{4})(?=\d)/g, '$1 ')
            .slice(0, 19);
    };

    const maskCardExpiry = (value) => {
        return value
            .replace(/\D/g, '')
            .replace(/(\d{2})(\d{1,2})/, '$1/$2')
            .slice(0, 5);
    };

    // ------------------------------------------------------------------------
    // Attach Listeners
    // ------------------------------------------------------------------------

    const applyMask = (selector, maskFunction) => {
        const els = document.querySelectorAll(selector);
        els.forEach(el => {
            el.addEventListener('input', (e) => {
                const start = e.target.selectionStart;
                const prevLength = e.target.value.length;

                e.target.value = maskFunction(e.target.value);

                // Try to maintain cursor position
                const lengthDiff = e.target.value.length - prevLength;
                if (start !== prevLength) {
                    e.target.setSelectionRange(start + lengthDiff, start + lengthDiff);
                }
            });
        });
    };

    // Input Identifiers (Add these classes/ids to your HTML inputs)
    applyMask('input[name="cpf"], #cpf', maskCPF);
    applyMask('input[name="phone"], input[type="tel"], #telefone', maskPhone);
    applyMask('input[name="cep"], #cep, input[name="postalCode"], #checkout-cep', maskCEP);
    applyMask('input[name="card_number"], #cardNumber, input[name="ccNumber"], #cc-number', maskCardNumber);
    applyMask('input[name="card_expiry"], #cardExpiry, input[name="ccExp"], #cc-exp', maskCardExpiry);

    // ------------------------------------------------------------------------
    // ViaCEP Integration
    // ------------------------------------------------------------------------

    const cepInputs = document.querySelectorAll('input[name="cep"], #cep, input[name="postalCode"], #checkout-cep');

    cepInputs.forEach(input => {
        input.addEventListener('blur', async (e) => {
            const cep = e.target.value.replace(/\D/g, '');
            if (cep.length === 8) {
                try {
                    if (window.AppLog) window.AppLog.info(`Buscando ViaCEP: ${cep}`);

                    // Show loading state if we have a target
                    const addressInputs = {
                        street: document.querySelector('#rua, #checkout-address, input[name="street"], input[name="addressLine1"]'),
                        neighborhood: document.querySelector('#bairro, input[name="neighborhood"]'),
                        city: document.querySelector('#cidade, #checkout-city, input[name="city"]'),
                        state: document.querySelector('#estado, input[name="state"]')
                    };

                    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
                    const data = await response.json();

                    if (data.erro) {
                        if (window.AppLog) window.AppLog.warn('CEP não encontrado.');
                        e.target.classList.add('border-status-error');
                        // Should implement a toast here if available globally
                        return;
                    }

                    e.target.classList.remove('border-status-error');

                    // Autofill if inputs exist on page
                    if (addressInputs.street) addressInputs.street.value = data.logradouro;
                    if (addressInputs.neighborhood) addressInputs.neighborhood.value = data.bairro;
                    if (addressInputs.city) addressInputs.city.value = data.localidade;
                    if (addressInputs.state) addressInputs.state.value = data.uf;

                    // Focus number input automatically
                    const numberInput = document.querySelector('#numero, input[name="number"]');
                    if (numberInput) {
                        numberInput.focus();
                    }

                } catch (err) {
                    if (window.AppLog) window.AppLog.error('Erro ao buscar CEP', err);
                }
            }
        });
    });

    // Validations Exposure
    window.SaborValidators = {
        isValidCPF: (cpf) => {
            cpf = cpf.replace(/\D/g, '');
            if (cpf.length !== 11) return false;
            // Rejeita sequências repetidas (ex: 111.111.111-11)
            if (/^(\d)\1+$/.test(cpf)) return false;

            // Cálculo do 1º dígito verificador
            let sum = 0;
            for (let i = 0; i < 9; i++) sum += parseInt(cpf[i]) * (10 - i);
            let remainder = (sum * 10) % 11;
            if (remainder === 10 || remainder === 11) remainder = 0;
            if (remainder !== parseInt(cpf[9])) return false;

            // Cálculo do 2º dígito verificador
            sum = 0;
            for (let i = 0; i < 10; i++) sum += parseInt(cpf[i]) * (11 - i);
            remainder = (sum * 10) % 11;
            if (remainder === 10 || remainder === 11) remainder = 0;
            if (remainder !== parseInt(cpf[10])) return false;

            return true;
        }
    };
});
