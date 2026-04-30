// ===== Invoices Logic =====

document.addEventListener('DOMContentLoaded', () => {
  renderInvoicesStats();
  populateClientFilters();
  renderInvoicesTable();
});

function renderInvoicesStats() {
  const invoices = DB.getInvoices();
  let total = 0, paid = 0, outstanding = 0;

  invoices.forEach(inv => {
    total += inv.amount;
    if (inv.status === 'paid') {
      paid += inv.amount;
    } else if (inv.status !== 'draft') {
      outstanding += inv.amount;
    }
  });

  const tEl = document.getElementById('inv-total-amount');
  const pEl = document.getElementById('inv-paid-amount');
  const oEl = document.getElementById('inv-outstanding-amount');
  
  if(tEl) tEl.textContent = formatCurrency(total);
  if(pEl) pEl.textContent = formatCurrency(paid);
  if(oEl) oEl.textContent = formatCurrency(outstanding);
}

function populateClientFilters() {
  const clients = DB.getClients();
  const filter = document.getElementById('inv-filter-client');
  if (!filter) return;
  filter.innerHTML = '<option value="">All Clients</option>' + 
    clients.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
}

function filterInvoices() {
  renderInvoicesTable();
}

function renderInvoicesTable() {
  const tbody = document.getElementById('invoices-tbody');
  if (!tbody) return;

  const clientFilter = document.getElementById('inv-filter-client')?.value || '';
  const statusFilter = document.getElementById('inv-filter-status')?.value || '';

  let invoices = DB.getInvoices();

  if (clientFilter) invoices = invoices.filter(i => i.clientId === clientFilter);
  if (statusFilter) invoices = invoices.filter(i => i.status === statusFilter);

  if (invoices.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-td">No invoices found. Create your first invoice!</td></tr>';
    return;
  }

  tbody.innerHTML = invoices.map(inv => {
    const client = DB.getClientById(inv.clientId);
    const project = DB.getProjectById(inv.projectId);
    
    return `
      <tr>
        <td style="font-weight:700">${inv.number}</td>
        <td>${client ? client.name : 'Unknown'}</td>
        <td>${project ? project.name : 'Unknown'}</td>
        <td>${formatDate(inv.issueDate)}</td>
        <td>${formatDate(inv.dueDate)}</td>
        <td style="font-weight:700">${formatCurrency(inv.amount)}</td>
        <td><span class="status-badge status-badge--${inv.status}">${inv.status}</span></td>
        <td>
          <button class="btn-icon btn-icon--view" onclick="viewInvoice('${inv.id}')" title="View">👁️</button>
          ${inv.status !== 'paid' ? `<button class="btn-icon" onclick="markPaid('${inv.id}')" title="Mark Paid">💰</button>` : ''}
          <button class="btn-icon" onclick="deleteInvoice('${inv.id}')" title="Delete">🗑</button>
        </td>
      </tr>
    `;
  }).join('');
}

// ===== Modals and Form =====

function openNewInvoiceModal() {
  const clients = DB.getClients();
  if (clients.length === 0) {
    showToast('Please add a client and project first before creating an invoice.', 'error');
    return;
  }

  const clientSel = document.getElementById('inv-client-select');
  clientSel.innerHTML = '<option value="">Select client…</option>' + 
    clients.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  
  document.getElementById('inv-project-select').innerHTML = '<option value="">Select project…</option>';
  document.getElementById('invoice-sessions-list').innerHTML = '<p class="empty-state">Select a project to load sessions.</p>';
  
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('inv-issue-date').value = today;
  
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  document.getElementById('inv-due-date').value = nextWeek.toISOString().split('T')[0];

  document.getElementById('inv-subtotal').textContent = '$0.00';
  document.getElementById('inv-tax').value = 0;
  document.getElementById('inv-total').textContent = '$0.00';
  document.getElementById('inv-notes').value = '';

  openModal('new-invoice-modal');
}

function loadClientProjects() {
  const clientId = document.getElementById('inv-client-select').value;
  const projectSel = document.getElementById('inv-project-select');
  if (!clientId) {
    projectSel.innerHTML = '<option value="">Select project…</option>';
    return;
  }

  const projects = DB.getProjectsByClient(clientId);
  projectSel.innerHTML = '<option value="">Select project…</option>' + 
    projects.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
  
  document.getElementById('invoice-sessions-list').innerHTML = '<p class="empty-state">Select a project to load sessions.</p>';
  recalcInvoice();
}

function loadProjectSessions() {
  const projectId = document.getElementById('inv-project-select').value;
  const list = document.getElementById('invoice-sessions-list');
  
  if (!projectId) {
    list.innerHTML = '<p class="empty-state">Select a project to load sessions.</p>';
    recalcInvoice();
    return;
  }

  const project = DB.getProjectById(projectId);
  const sessions = DB.getSessionsByProject(projectId).filter(s => !s.invoiced);

  if (sessions.length === 0) {
    list.innerHTML = '<p class="empty-state">No unbilled sessions found for this project.</p>';
    recalcInvoice();
    return;
  }

  list.innerHTML = sessions.map(s => {
    const amt = s.hours * project.rate;
    return `
      <div class="invoice-session-row">
        <input type="checkbox" class="session-cb" value="${s.id}" data-amount="${amt}" onchange="recalcInvoice()" checked />
        <span>${formatDate(s.date)}</span>
        <span style="flex:1; margin-left:10px; color:var(--text-muted)">${s.description}</span>
        <span style="font-weight:600">${formatHours(s.hours)}</span>
        <span style="color:var(--green); width:70px; text-align:right">${formatCurrency(amt)}</span>
      </div>
    `;
  }).join('');

  recalcInvoice();
}

function recalcInvoice() {
  const cbs = document.querySelectorAll('.session-cb:checked');
  let subtotal = 0;
  cbs.forEach(cb => {
    subtotal += parseFloat(cb.dataset.amount);
  });

  const taxRate = parseFloat(document.getElementById('inv-tax').value) || 0;
  const total = subtotal + (subtotal * (taxRate / 100));

  document.getElementById('inv-subtotal').textContent = formatCurrency(subtotal);
  document.getElementById('inv-total').textContent = formatCurrency(total);
}

function handleCreateInvoice(e) {
  e.preventDefault();
  const clientId = document.getElementById('inv-client-select').value;
  const projectId = document.getElementById('inv-project-select').value;
  const issueDate = document.getElementById('inv-issue-date').value;
  const dueDate = document.getElementById('inv-due-date').value;
  const notes = document.getElementById('inv-notes').value;
  const tax = parseFloat(document.getElementById('inv-tax').value) || 0;

  const cbs = document.querySelectorAll('.session-cb:checked');
  if (cbs.length === 0) {
    showToast('Please select at least one session to bill.', 'error');
    return;
  }

  const sessionIds = Array.from(cbs).map(cb => cb.value);
  let subtotal = 0;
  cbs.forEach(cb => {
    subtotal += parseFloat(cb.dataset.amount);
  });
  const total = subtotal + (subtotal * (tax / 100));

  const invoice = {
    clientId,
    projectId,
    issueDate,
    dueDate,
    notes,
    tax,
    subtotal,
    amount: total,
    sessionIds
  };

  DB.addInvoice(invoice);
  DB.markSessionsInvoiced(sessionIds);
  
  closeModal('new-invoice-modal');
  renderInvoicesStats();
  renderInvoicesTable();
  showToast('Invoice generated successfully!');
}

function deleteInvoice(id) {
  if(!confirm('Are you sure you want to delete this invoice? The sessions will NOT be marked as unbilled automatically.')) return;
  DB.deleteInvoice(id);
  renderInvoicesStats();
  renderInvoicesTable();
  showToast('Invoice deleted.');
}

function markPaid(id) {
  DB.updateInvoiceStatus(id, 'paid');
  renderInvoicesStats();
  renderInvoicesTable();
  showToast('Invoice marked as paid!');
}

function viewInvoice(id) {
  const invoices = DB.getInvoices();
  const inv = invoices.find(i => i.id === id);
  if (!inv) return;

  const client = DB.getClientById(inv.clientId);
  const project = DB.getProjectById(inv.projectId);
  const currentUser = DB.getCurrentUser();
  
  const allSessions = DB.getSessions();
  const billedSessions = allSessions.filter(s => inv.sessionIds.includes(s.id));

  let html = `
    <div class="inv-prev-header">
      <div>
        <div class="inv-prev-logo">⚡ FreelanceFlow</div>
      </div>
      <div class="inv-prev-num">
        INVOICE
        <strong>${inv.number}</strong>
      </div>
    </div>
    
    <div class="inv-prev-parties">
      <div>
        <div class="inv-prev-label">From:</div>
        <div class="inv-prev-name">${currentUser ? currentUser.name : 'Freelancer'}</div>
        <div class="inv-prev-sub">${currentUser ? currentUser.email : ''}</div>
      </div>
      <div>
        <div class="inv-prev-label">Billed To:</div>
        <div class="inv-prev-name">${client ? client.name : 'Unknown Client'}</div>
        <div class="inv-prev-sub">${client && client.company ? client.company : ''}</div>
        <div class="inv-prev-sub">${client ? client.email : ''}</div>
      </div>
    </div>
    
    <div class="inv-prev-dates">
      <div class="inv-prev-date-item">
        <div class="inv-prev-label">Issue Date</div>
        <div>${formatDate(inv.issueDate)}</div>
      </div>
      <div class="inv-prev-date-item">
        <div class="inv-prev-label">Due Date</div>
        <div>${formatDate(inv.dueDate)}</div>
      </div>
    </div>
    
    <table class="inv-prev-table">
      <thead>
        <tr>
          <th>Description</th>
          <th>Date</th>
          <th style="text-align:right">Hours</th>
          <th style="text-align:right">Rate</th>
          <th style="text-align:right">Amount</th>
        </tr>
      </thead>
      <tbody>
  `;

  billedSessions.forEach(s => {
    const amt = s.hours * project.rate;
    html += `
      <tr>
        <td>${s.description}</td>
        <td>${formatDate(s.date)}</td>
        <td style="text-align:right">${s.hours.toFixed(2)}</td>
        <td style="text-align:right">${formatCurrency(project.rate)}</td>
        <td style="text-align:right">${formatCurrency(amt)}</td>
      </tr>
    `;
  });

  html += `
      </tbody>
    </table>
    
    <div class="inv-prev-totals">
      <div class="inv-prev-total-row">
        <span>Subtotal:</span>
        <span style="width:100px;text-align:right">${formatCurrency(inv.subtotal)}</span>
      </div>
  `;

  if (inv.tax > 0) {
    const taxAmt = inv.amount - inv.subtotal;
    html += `
      <div class="inv-prev-total-row">
        <span>Tax (${inv.tax}%):</span>
        <span style="width:100px;text-align:right">${formatCurrency(taxAmt)}</span>
      </div>
    `;
  }

  html += `
      <div class="inv-prev-total-row grand">
        <span>Total Due:</span>
        <span style="width:100px;text-align:right">${formatCurrency(inv.amount)}</span>
      </div>
    </div>
  `;

  if (inv.notes) {
    html += `<div class="inv-prev-notes"><strong>Notes:</strong><br/>${inv.notes}</div>`;
  }

  document.getElementById('invoice-preview-content').innerHTML = html;
  openModal('invoice-preview-modal');
}

function printInvoice() {
  const content = document.getElementById('invoice-preview-content').innerHTML;
  const printWindow = window.open('', '_blank');
  
  // Minimal print CSS
  const css = `
    body { font-family: 'Inter', Arial, sans-serif; padding: 40px; color: #111; }
    .inv-prev-header { display: flex; justify-content: space-between; margin-bottom: 40px; }
    .inv-prev-logo { font-size: 24px; font-weight: bold; color: #6c63ff; }
    .inv-prev-num { text-align: right; color: #666; font-size: 14px; }
    .inv-prev-num strong { display: block; font-size: 20px; color: #111; }
    .inv-prev-parties { display: flex; gap: 60px; margin-bottom: 30px; }
    .inv-prev-label { font-size: 11px; font-weight: bold; color: #888; text-transform: uppercase; margin-bottom: 4px; }
    .inv-prev-name { font-size: 16px; font-weight: bold; }
    .inv-prev-sub { font-size: 14px; color: #555; }
    .inv-prev-dates { display: flex; gap: 40px; margin-bottom: 30px; }
    .inv-prev-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
    .inv-prev-table th { text-align: left; padding: 10px; border-bottom: 2px solid #ddd; font-size: 12px; color: #555; }
    .inv-prev-table td { padding: 10px; border-bottom: 1px solid #eee; font-size: 14px; }
    .inv-prev-totals { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
    .inv-prev-total-row { display: flex; font-size: 14px; }
    .inv-prev-total-row.grand { font-size: 18px; font-weight: bold; margin-top: 8px; border-top: 2px solid #000; padding-top: 8px; }
    .inv-prev-notes { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #555; }
  `;
  
  printWindow.document.write(`
    <html>
      <head>
        <title>Invoice</title>
        <style>${css}</style>
      </head>
      <body>${content}</body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 250);
}
