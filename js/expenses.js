import { expenseArray, selectedExpenseId } from "./state.js";
import {
    amountInput,
    dateInput,
    expenseList,
    titleInput,
    userNameSelect,
    transactionFinalTotal,
    leftSideUser,
    rightSideUser,
} from "./dom.js";
import { openEditExpenseModal } from "./modal.js";
import { saveExpenses } from "./storage.js";

const expenseSortComparators = {
    "date-desc": (a, b) => b.date.localeCompare(a.date),
    "date-asc": (a, b) => a.date.localeCompare(b.date),
    "title-asc": (a, b) => a.title.localeCompare(b.title),
    "title-desc": (a, b) => b.title.localeCompare(a.title),
    "amount-asc": (a, b) => a.amount - b.amount,
    "amount-desc": (a, b) => b.amount - a.amount,
};
let activeExpenseSortOrder = "date-desc";

export const groupExpenseYearMonth = () => {
    // groups the expenses by month and year. cuts off the day
    // Returns an object where each key is a month (YYYY-MM)
    // and the value is an array of expenses for that month.
    const expenseMonth = expenseArray.reduce((groups, expense) => {
        const monthKey = expense.date.slice(0, 7);
        groups[monthKey] ||= [];
        groups[monthKey].push(expense);
        return groups;
    }, {});

    return expenseMonth;
};

export const renderMonthExpenses = (monthKey) => {
    // renders the month expense list
    const groupedExpenses = groupExpenseYearMonth();
    const monthExpenses = (groupedExpenses[monthKey] || []).slice();
    monthExpenses.sort(expenseSortComparators[activeExpenseSortOrder]);

    expenseList.innerHTML = ""; // Clear the current expense list before rendering.

    monthExpenses.forEach((expense) => {
        createExpenseElement(expense);
    });
};

export const setExpenseSortOrder = (sortOrder) => {
    if (!Object.hasOwn(expenseSortComparators, sortOrder)) {
        throw new TypeError(`Unsupported expense sort order: ${sortOrder}`);
    }

    activeExpenseSortOrder = sortOrder;
};

const createExpenseElement = (expense) => {
    // creates the expense and append expense-group dom

    const expenseTitle = document.createElement("h5");
    const expenseDate = document.createElement("h6");
    const expenseUserPaid = document.createElement("h6");
    const expenseCost = document.createElement("h6");
    const expenseGroup = document.createElement("div");
    const expenseLeft = document.createElement("div");

    expenseGroup.classList.add("expense-group");
    expenseList.appendChild(expenseGroup);

    expenseLeft.classList.add("expense-left");
    expenseGroup.appendChild(expenseLeft);

    expenseTitle.classList.add("expense-title");
    expenseTitle.innerText = expense.title;
    expenseLeft.appendChild(expenseTitle);

    expenseDate.classList.add("expense-date", "expense-info");
    expenseDate.innerText = expense.date;
    expenseLeft.appendChild(expenseDate);

    expenseUserPaid.classList.add("expense-user-name", "expense-info");
    expenseUserPaid.innerText = `paid by ${expense.paid}`;
    expenseLeft.appendChild(expenseUserPaid);

    expenseCost.classList.add("expense-cost");
    expenseCost.innerText = `$${expense.amount.toFixed(2)}`;
    expenseGroup.appendChild(expenseCost);

    expenseGroup.addEventListener("click", function () {
        openEditExpenseModal(expense);
    });

    console.log(expense);
};

export const updateSelectedExpense = (monthKey) => {
    // updates a selected expense
    const expenseToEdit = expenseArray.find((expense) => {
        return expense.id === selectedExpenseId;
    });

    if (!expenseToEdit) return;

    expenseToEdit.title = titleInput.value;
    expenseToEdit.date = dateInput.value;
    expenseToEdit.paid = userNameSelect.value;
    expenseToEdit.amount = Number(amountInput.value);

    saveExpenses(); // updates local storage expense data

    renderMonthExpenses(monthKey);
};

export const removeExpense = (monthKey) => {
    // deletes the expense
    const expenseIndex = expenseArray.findIndex((expense) => {
        return expense.id === selectedExpenseId;
    });

    if (expenseIndex !== -1) {
        expenseArray.splice(expenseIndex, 1);
    }

    saveExpenses();

    renderMonthExpenses(monthKey); // renders the current time
};

export const calculateTotalMonthlyExpenses = (monthKey) => {
    const groupExpenses = groupExpenseYearMonth();
    const monthExpenses = groupExpenses[monthKey] || [];
    return monthExpenses.length;
};

export const calculateTotalMonthlyAmount = (monthKey) => {
    const groupExpenses = groupExpenseYearMonth();
    const monthExpenses = groupExpenses[monthKey] || [];

    const totalMonthExpense = monthExpenses.reduce((acc, expense) => {
        return acc + expense.amount;
    }, 0);
    return totalMonthExpense;
};

export const calculateAllExpensesAmount = () => {
    const totalExpenseAmount = expenseArray.reduce((acc, expense) => {
        return acc + expense.amount;
    }, 0);
    return totalExpenseAmount;
};

export const calculateAllExpenses = () => expenseArray.length; // returns the total expenses in the array

export const calculateMonthlyNetBalance = (monthKey, userOne, userTwo) => {
    const groupExpenses = groupExpenseYearMonth();
    const monthExpenses = groupExpenses[monthKey] || [];

    const userOneExpenses = monthExpenses.filter((expense) => {
        return expense.paid === userOne;
    });
    const userOneTotal = userOneExpenses.reduce((sum, expense) => {
        return sum + expense.amount;
    }, 0);

    const userTwoExpenses = monthExpenses.filter((expense) => {
        return expense.paid === userTwo;
    });
    const userTwoTotal = userTwoExpenses.reduce((sum, expense) => {
        return sum + expense.amount;
    }, 0);

    const difference = userOneTotal - userTwoTotal;
    return difference / 2;
};

export const calculateMonthlyBalance = (
    monthKey,
    userOne,
    userTwo,
    balanceCheckpoint = 0,
) => {
    const balance =
        calculateMonthlyNetBalance(monthKey, userOne, userTwo) -
        balanceCheckpoint;
    transactionFinalTotal.textContent = Math.abs(balance).toFixed(2);

    if (balance > 0) {
        rightSideUser.classList.remove("hidden-display");
        leftSideUser.classList.add("hidden-display");
    } else if (balance < 0) {
        leftSideUser.classList.remove("hidden-display");
        rightSideUser.classList.add("hidden-display");
    } else {
        leftSideUser.classList.add("hidden-display");
        rightSideUser.classList.add("hidden-display");
    }

    return balance;
};
