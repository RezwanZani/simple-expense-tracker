// script.js - Personal Expense Tracker

// Architecture:
// - StorageManager: LocalStorage operations with error handling
// - Components: Logical abstraction for UI sections
// - App: Main orchestrator

/**
 * StorageManager
 * Handles safe persistence of expense data.
 * Defends against malformed JSON and corrupted LocalStorage.
 */
class StorageManager {
    static STORAGE_KEY = 'expenses';

    /**
     * @returns {Array} Array of expense objects
     */
    static load() {
        try {
            const rawData = localStorage.getItem(this.STORAGE_KEY);
            if (!rawData) return [];

            const parsedData = JSON.parse(rawData);

            // Validate the schema of the parsed data to prevent injection/corruption crashes
            if (!Array.isArray(parsedData)) {
                console.warn('LocalStorage data is not an array. Resetting.');
                return [];
            }

            const validData = parsedData.filter(item => {
                return item
                    && typeof item.id === 'string'
                    && typeof item.type === 'string'
                    && typeof item.name === 'string'
                    && typeof item.amount === 'number'
                    && !isNaN(item.amount)
                    && typeof item.category === 'string'
                    && typeof item.date === 'string'
                    && typeof item.time === 'string'
                    && typeof item.createdAt === 'number';
            });

            return validData;
        } catch (error) {
            console.error('Failed to parse expenses from LocalStorage:', error);
            // Fallback to empty state securely in case of severe corruption
            return [];
        }
    }

    /**
     * @param {Array} expenses 
     */
    static save(expenses) {
        try {
            // Only stringify if we are sure it's an array
            if (!Array.isArray(expenses)) throw new Error("Expected an array of expenses");
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(expenses));
        } catch (error) {
            console.error('Failed to save expenses to LocalStorage:', error);
            alert('Warning: Failed to save data locally. Your browser might be blocking storage.');
        }
    }
}

/**
 * Main Application logic and component orchestration
 */
class ExpenseTrackerApp {
    constructor() {
        this.expenses = StorageManager.load();

        // UI Elements
        this.form = document.getElementById('expense-form');
        this.typeInputs = document.getElementsByName('type');
        this.nameInput = document.getElementById('expense-name');
        this.amountInput = document.getElementById('expense-amount');
        this.categoryInput = document.getElementById('expense-category');
        this.dateInput = document.getElementById('expense-date');
        this.timeInput = document.getElementById('expense-time');

        this.nameError = document.getElementById('name-error');
        this.amountError = document.getElementById('amount-error');
        this.categoryError = document.getElementById('category-error');
        this.dateError = document.getElementById('date-error');
        this.timeError = document.getElementById('time-error');

        this.submitBtn = document.getElementById('submit-btn');
        this.cancelEditBtn = document.getElementById('cancel-edit-btn');
        this.printBtn = document.getElementById('btn-print');

        this.listEl = document.getElementById('expense-list');
        this.totalEl = document.getElementById('total-summary');
        this.incomeEl = document.getElementById('income-summary');
        this.expenseEl = document.getElementById('expense-summary');

        this.chartInstance = null;
        this.editingId = null;

        // CSS Variables for Chart
        this.styles = getComputedStyle(document.documentElement);
        this.textColor = this.styles.getPropertyValue('--text').trim();
        this.accentColor = this.styles.getPropertyValue('--accent').trim();

        this.init();
    }

    init() {
        this.bindEvents();
        this.render();
    }

    bindEvents() {
        this.form.addEventListener('submit', (e) => this.handleFormSubmit(e));

        this.cancelEditBtn.addEventListener('click', () => this.cancelEdit());

        this.printBtn.addEventListener('click', () => window.print());

        // Delegate action events
        this.listEl.addEventListener('click', (e) => {
            const deleteBtn = e.target.closest('.btn-delete');
            const editBtn = e.target.closest('.btn-edit');

            if (deleteBtn) {
                const id = deleteBtn.getAttribute('data-id');
                this.deleteExpense(id);
            } else if (editBtn) {
                const id = editBtn.getAttribute('data-id');
                this.startEdit(id);
            }
        });
    }

    handleFormSubmit(e) {
        e.preventDefault();

        // Reset errors
        this.nameError.textContent = '';
        this.amountError.textContent = '';
        this.categoryError.textContent = '';
        this.dateError.textContent = '';
        this.timeError.textContent = '';

        let isValid = true;

        // Find selected radio
        let selectedType = 'expense';
        for (const radio of this.typeInputs) {
            if (radio.checked) {
                selectedType = radio.value;
                break;
            }
        }

        const nameVal = this.nameInput.value.trim();
        const amountVal = parseFloat(this.amountInput.value);
        const categoryVal = this.categoryInput.value.trim();
        const dateVal = this.dateInput.value;
        const timeVal = this.timeInput.value;

        // Validation: No empty name
        if (!nameVal) {
            this.nameError.textContent = 'Description is required.';
            isValid = false;
        }

        // Validation: Amount must be positive number
        if (isNaN(amountVal) || amountVal <= 0) {
            this.amountError.textContent = 'Enter a valid amount > 0.';
            isValid = false;
        }

        if (!categoryVal) {
            this.categoryError.textContent = 'Category required.';
            isValid = false;
        }

        if (!dateVal) {
            this.dateError.textContent = 'Date required.';
            isValid = false;
        }

        if (!timeVal) {
            this.timeError.textContent = 'Time required.';
            isValid = false;
        }

        if (!isValid) return;

        if (this.editingId) {
            // Update existing
            const index = this.expenses.findIndex(exp => exp.id === this.editingId);
            if (index !== -1) {
                this.expenses[index].type = selectedType;
                this.expenses[index].name = nameVal;
                this.expenses[index].amount = amountVal;
                this.expenses[index].category = categoryVal;
                this.expenses[index].date = dateVal;
                this.expenses[index].time = timeVal;
            }
            this.cancelEdit();
        } else {
            // Add new expense
            const newExpense = {
                id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
                type: selectedType,
                name: nameVal, // We do NOT sanitize here, we sanitize upon rendering to prevent data loss.
                amount: amountVal,
                category: categoryVal,
                date: dateVal,
                time: timeVal,
                createdAt: Date.now()
            };

            this.expenses.push(newExpense);
        }

        // Persist & Update UI
        this.updateState();

        // Reset Form
        if (!this.editingId) {
            this.form.reset();
            this.nameInput.focus();
        }
    }

    startEdit(id) {
        const expense = this.expenses.find(exp => exp.id === id);
        if (!expense) return;

        this.editingId = id;

        for (const radio of this.typeInputs) {
            if (radio.value === expense.type) {
                radio.checked = true;
            }
        }

        this.nameInput.value = expense.name;
        this.amountInput.value = expense.amount;
        this.categoryInput.value = expense.category || '';
        this.dateInput.value = expense.date || '';
        this.timeInput.value = expense.time || '';

        this.submitBtn.textContent = 'Update Transaction';
        this.cancelEditBtn.style.display = 'inline-block';
        this.nameInput.focus();
    }

    cancelEdit() {
        this.editingId = null;
        this.form.reset();

        // Reset type to default
        document.querySelector('input[name="type"][value="expense"]').checked = true;

        this.submitBtn.textContent = 'Add Transaction';
        this.cancelEditBtn.style.display = 'none';
        this.nameError.textContent = '';
        this.amountError.textContent = '';
        this.categoryError.textContent = '';
        this.dateError.textContent = '';
        this.timeError.textContent = '';
    }

    deleteExpense(id) {
        this.expenses = this.expenses.filter(exp => exp.id !== id);
        this.updateState();
    }

    updateState() {
        StorageManager.save(this.expenses);
        this.render();
    }

    calculateTotal() {
        let totalIncome = 0;
        let totalExpense = 0;

        this.expenses.forEach(item => {
            if (item.type === 'income') {
                totalIncome += item.amount;
            } else {
                totalExpense += item.amount;
            }
        });

        return {
            income: totalIncome,
            expense: totalExpense,
            net: totalIncome - totalExpense
        };
    }

    formatCurrency(value) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(value);
    }

    renderList() {
        this.listEl.innerHTML = ''; // Safe because we use textContent for dynamic parts

        if (this.expenses.length === 0) {
            const emptyState = document.createElement('li');
            emptyState.className = 'empty-state';
            emptyState.textContent = 'No expenses recorded yet.';
            this.listEl.appendChild(emptyState);
            return;
        }

        // Sort by newest first
        const sortedExpenses = [...this.expenses].sort((a, b) => b.createdAt - a.createdAt);

        sortedExpenses.forEach(expense => {
            const li = document.createElement('li');
            li.className = `expense-item ${expense.type}`;

            // Date/Time Group
            const timeDiv = document.createElement('div');
            timeDiv.className = 'cell-group';

            const dateSpan = document.createElement('span');
            dateSpan.className = 'expense-name';
            dateSpan.textContent = expense.date;

            const timeSpan = document.createElement('span');
            timeSpan.className = 'expense-subtext';
            timeSpan.textContent = expense.time;

            timeDiv.appendChild(dateSpan);
            timeDiv.appendChild(timeSpan);

            // Desc/Cat Group
            const descDiv = document.createElement('div');
            descDiv.className = 'cell-group';

            const nameSpan = document.createElement('span');
            nameSpan.className = 'expense-name';
            // SECURITY: Use textContent to natively HTML-encode user input and prevent XSS
            nameSpan.textContent = expense.name;

            const catSpan = document.createElement('span');
            catSpan.className = 'expense-subtext';
            catSpan.textContent = expense.category;

            descDiv.appendChild(nameSpan);
            descDiv.appendChild(catSpan);

            // Amount
            const amountSpan = document.createElement('span');
            amountSpan.className = `expense-amount ${expense.type}`;
            const prefix = expense.type === 'income' ? '+' : '-';
            amountSpan.textContent = `${prefix}${this.formatCurrency(expense.amount)}`;

            const actionDiv = document.createElement('div');
            actionDiv.className = 'action-buttons action-col';

            const editBtn = document.createElement('button');
            editBtn.className = 'btn-edit';
            editBtn.setAttribute('data-id', expense.id);
            editBtn.setAttribute('aria-label', `Edit ${expense.name}`);
            editBtn.innerHTML = '✎'; // Safe HTML entity/unicode

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn-delete';
            deleteBtn.setAttribute('data-id', expense.id);
            deleteBtn.setAttribute('aria-label', `Delete ${expense.name}`);
            deleteBtn.innerHTML = '&times;'; // Safe HTML entity

            actionDiv.appendChild(editBtn);
            actionDiv.appendChild(deleteBtn);

            li.appendChild(timeDiv);
            li.appendChild(descDiv);
            li.appendChild(amountSpan);
            li.appendChild(actionDiv);

            this.listEl.appendChild(li);
        });
    }

    renderTotal() {
        const totals = this.calculateTotal();

        this.incomeEl.textContent = this.formatCurrency(totals.income);
        this.expenseEl.textContent = this.formatCurrency(totals.expense);

        const prefix = totals.net >= 0 ? '' : '-';
        this.totalEl.textContent = `${prefix}${this.formatCurrency(Math.abs(totals.net))}`;
    }

    renderChart() {
        const ctx = document.getElementById('expense-chart');

        // If chart.js is not yet loaded, we will fail gracefully
        if (typeof Chart === 'undefined') {
            console.warn('Chart.js not loaded');
            return;
        }

        // Aggregate ONLY expenses by category for chart clarity
        const aggregated = {};
        this.expenses.forEach(exp => {
            if (exp.type === 'expense') {
                const cat = exp.category || 'Uncategorized';
                aggregated[cat] = (aggregated[cat] || 0) + exp.amount;
            }
        });

        const labels = Object.keys(aggregated);
        const data = Object.values(aggregated);

        // Destroy existing chart instance to prevent memory leaks and glitching
        if (this.chartInstance) {
            this.chartInstance.destroy();
        }

        this.chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Expenses ($)',
                    data: data,
                    backgroundColor: 'rgba(255, 77, 77, 0.6)', // error red
                    borderColor: 'rgba(255, 77, 77, 1)',
                    borderWidth: 1,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15, 17, 19, 0.9)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        titleFont: { family: 'Inter', size: 13 },
                        bodyFont: { family: 'Inter', size: 14, weight: 'bold' },
                        borderColor: 'rgba(255, 255, 255, 0.1)',
                        borderWidth: 1,
                        padding: 10,
                        callbacks: {
                            label: (context) => this.formatCurrency(context.raw)
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(255, 255, 255, 0.05)',
                        },
                        ticks: {
                            color: 'rgba(214, 214, 214, 0.7)',
                            font: { family: 'Inter' },
                            callback: (value) => '$' + value
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: 'rgba(214, 214, 214, 0.7)',
                            font: { family: 'Inter' },
                            // SECURITY: Chart.js safely handles string labels, but we still map them just in case
                            callback: function (val, index) {
                                return Chart.defaults.font.family // Prevent execution, return raw string label text
                                    ? this.getLabelForValue(val)
                                    : '';
                            }
                        }
                    }
                }
            }
        });
    }

    render() {
        this.renderList();
        this.renderTotal();

        // Chart rendering depends on a canvas and Chart.js
        // We defer it slightly to ensure DOM & script loading is ready
        setTimeout(() => this.renderChart(), 0);
    }
}

// Initialize on DOMContentLoaded to ensure elements are available
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ExpenseTrackerApp();
});
