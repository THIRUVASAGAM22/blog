let myToken = null;
let editingId = null;
let allBlogs = [];
let visibleCount = 20; // Start by showing 20 blogs

function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(';').shift();
}

myToken = getCookie('userToken');

async function fetchBlogs() {
  const res = await fetch('/api/blogs');
  const blogs = await res.json();
  allBlogs = blogs;
  renderBlogs(true);
}

function renderBlogs(scrollToBottom = false) {
  const container = document.getElementById('blog-container');
  container.innerHTML = '';

  const slice = allBlogs.slice(0, visibleCount);
  slice.forEach(b => {
    const div = document.createElement('div');
    div.className = 'blog';
    div.innerHTML = `
      <p>${escapeHtml(b.content)}</p>
      <small>${new Date(b.created_at).toLocaleString()}</small>
    `;

    if (b.author_token === myToken) {
      const actions = document.createElement('div');
      actions.className = 'actions';
      actions.innerHTML = `
        <button class="action-btn edit" data-id="${b.id}" data-content="${escapeHtml(b.content)}">Edit</button>
        <button class="action-btn delete" data-id="${b.id}">Delete</button>
      `;
      div.appendChild(actions);
    }

    container.appendChild(div);
  });

  if (visibleCount < allBlogs.length) {
    document.getElementById('load-more-section').style.display = 'block';
  } else {
    document.getElementById('load-more-section').style.display = 'none';
  }

  // Attach actions
  document.querySelectorAll('.edit').forEach(btn => {
    btn.addEventListener('click', e => openEditModal(e.target.dataset.id, e.target.dataset.content));
  });
  document.querySelectorAll('.delete').forEach(btn => {
    btn.addEventListener('click', e => deleteBlog(e.target.dataset.id));
  });

  if (scrollToBottom) {
    container.scrollTop = container.scrollHeight;
  }
}

document.getElementById('load-more-btn').addEventListener('click', () => {
  visibleCount += 20;
  renderBlogs();
});

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

document.getElementById('post-btn').addEventListener('click', async () => {
  const content = document.getElementById('post-content').value.trim();
  if (!content) return alert('Cannot post empty content');
  await fetch('/api/blogs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content })
  });
  document.getElementById('post-content').value = '';
  await fetchBlogs();
  renderBlogs(true); // Auto-scroll to bottom
});

async function deleteBlog(id) {
  if (!confirm('Delete this post?')) return;
  await fetch(`/api/blogs/${id}`, { method: 'DELETE' });
  await fetchBlogs();
}

const modal = document.getElementById('edit-modal');
const editContent = document.getElementById('edit-content');

function openEditModal(id, content) {
  editingId = id;
  editContent.value = content;
  modal.style.display = 'flex';
}

document.getElementById('save-edit').addEventListener('click', async () => {
  const content = editContent.value.trim();
  if (!content) return alert('Cannot save empty post');
  await fetch(`/api/blogs/${editingId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content })
  });
  modal.style.display = 'none';
  await fetchBlogs();
});

document.getElementById('cancel-edit').addEventListener('click', () => {
  modal.style.display = 'none';
});

window.addEventListener('click', e => {
  if (e.target === modal) modal.style.display = 'none';
});

fetchBlogs();
setInterval(fetchBlogs, 5000);
