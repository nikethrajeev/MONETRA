import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/utils/budgetValidation.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;
const loadedModule = { exports: {} };
vm.runInNewContext(compiled, { exports: loadedModule.exports, module: loadedModule });
const { normalizeBudgetResponse, validateBudgetForm } = loadedModule.exports;

const validInput = {
  name: 'Rent',
  categoryId: 2,
  validCategoryIds: [2, 4],
  amount: '1200',
  month: 6,
  year: 2026,
};

test('rejects an empty budget name', () => {
  const result = validateBudgetForm({ ...validInput, name: '   ' });
  assert.equal(result.errors.name, 'Budget Name cannot be empty');
  assert.deepEqual(Object.keys(result.errors), ['name']);
  assert.equal(result.payload, null);
});

test('accepts a valid name and trims surrounding whitespace', () => {
  const result = validateBudgetForm({ ...validInput, name: '  Rent  ' });
  assert.equal(result.errors.name, undefined);
  assert.equal(result.payload.name, 'Rent');
});

test('rejects names longer than 100 characters', () => {
  const result = validateBudgetForm({ ...validInput, name: 'x'.repeat(101) });
  assert.equal(result.errors.name, 'Budget Name must be 100 characters or fewer');
});

test('rejects a category ID not present in the available categories', () => {
  const result = validateBudgetForm({ ...validInput, categoryId: 3 });
  assert.equal(result.errors.categoryId, 'Please select a valid category');
});

test('rejects non-positive limits and invalid month/year values', () => {
  const result = validateBudgetForm({ ...validInput, amount: '0', month: 13, year: 1999 });
  assert.equal(result.errors.amount, 'Monthly limit must be greater than zero');
  assert.equal(result.errors.month, 'Month must be between 1 and 12');
  assert.equal(result.errors.year, 'Year must be between 2000 and 2100');
});

test('returns the backend POST payload shape for a complete valid budget', () => {
  const result = validateBudgetForm({ ...validInput, name: '  Rent  ' });
  assert.deepEqual(JSON.parse(JSON.stringify(result.payload)), {
    name: 'Rent',
    categoryId: 2,
    amount: 1200,
    month: 6,
    year: 2026,
  });
});

test('normalizes backend budget response fields used by the listing', () => {
  const budget = normalizeBudgetResponse({
    budgetId: 9,
    categoryId: 2,
    categoryName: 'Housing',
    name: 'Rent',
    budgetAmount: 1200,
    spentAmount: 300,
    remainingAmount: 900,
    percentageUsed: 25,
    status: 'OK',
    month: 6,
    year: 2026,
  });

  assert.equal(budget.id, 9);
  assert.equal(budget.amount, 1200);
  assert.equal(budget.budgetMonth, 6);
  assert.equal(budget.budgetYear, 2026);
  assert.equal(budget.name, 'Rent');
});
