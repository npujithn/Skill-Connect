/* global Cropper, fetch */
/* eslint-disable no-console, no-alert, no-undef, no-unused-vars */

// Initialize Google Translate Widget
function initializeGoogleTranslate() {
    // Check if the Google Translate element exists on the page
    if (!document.getElementById('google_translate_element')) return;

    // Dynamically load Google Translate script
    const script = document.createElement('script');
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.head.appendChild(script);

    // Define the callback function for Google Translate
    window.googleTranslateElementInit = function () {
        new window.google.translate.TranslateElement({
            pageLanguage: 'en', // Default language (English)
            includedLanguages: 'en,es,fr,hi,zh-CN,ar,de,ja,ru,pt', // Supported languages
            layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE,
            autoDisplay: false
        }, 'google_translate_element');
    };
}

// Signup Page (signup.html)
function initializeSignupPage() {
    const signupForm = document.getElementById('signupForm');
    const roleSelect = document.getElementById('role');
    const workFieldContainer = document.getElementById('workFieldContainer');
    const workplaceContainer = document.getElementById('workplaceContainer');

    if (!signupForm || !roleSelect || !workFieldContainer || !workplaceContainer) return;

    roleSelect.addEventListener('change', function () {
        workFieldContainer.classList.toggle('hidden', this.value !== 'worker');
        workplaceContainer.classList.toggle('hidden', this.value !== 'worker');
    });

    signupForm.addEventListener('submit', async function (event) {
        event.preventDefault();

        const fullName = document.getElementById('fullName').value.trim();
        const phoneNumber = document.getElementById('phoneNumber').value.trim();
        const aadharNumber = document.getElementById('aadharNumber').value.trim();
        const email = document.getElementById('email').value.trim();
        const role = document.getElementById('role').value;
        const workField = document.getElementById('workField').value.trim();
        const workplace = document.getElementById('workplace').value.trim();
        const passcode = document.getElementById('passcode').value.trim();

        // Client-side validation
        if (!fullName || !phoneNumber || !aadharNumber || !email || !role || !passcode) {
            alert('Please fill all required fields.');
            return;
        }

        if (role === 'worker' && (!workField || !workplace)) {
            alert('Please enter your work field and workplace.');
            return;
        }

        if (!/^\d{4}$/.test(passcode)) {
            alert('Passcode must be exactly 4 digits.');
            return;
        }

        if (!/^\d{10}$/.test(phoneNumber)) {
            alert('Phone number must be exactly 10 digits.');
            return;
        }

        if (!/^\d{12}$/.test(aadharNumber)) {
            alert('Aadhar number must be exactly 12 digits.');
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            alert('Please enter a valid email address.');
            return;
        }

        const userData = {
            fullName,
            phoneNumber,
            aadharNumber,
            email,
            role,
            passcode,
            ...(role === 'worker' && { workField, address: workplace })
        };

        try {
            const response = await fetch('http://localhost:3000/api/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData),
            });

            const result = await response.json();

            if (!response.ok) {
                console.error('Signup error response:', result);
                alert(`Signup failed: ${result.error}`);
            } else {
                alert('Signup successful! Please log in.');
                window.location.href = '/login.html';
            }
        } catch (error) {
            console.error('Signup error:', error);
            alert('Signup failed, please try again.');
        }
    });
}

// Login Page (login.html)
function initializeLoginPage() {
    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const phone = document.getElementById("phone").value.trim();
            const passcode = document.getElementById("passcode").value.trim();
            const role = document.querySelector('input[name="role"]:checked')?.value;

            // Client-side validation
            if (!phone || !passcode || !role) {
                alert('Please fill all fields and select a role.');
                return;
            }

            if (!/^\d{10}$/.test(phone)) {
                alert('Phone number must be exactly 10 digits.');
                return;
            }

            if (!/^\d{4}$/.test(passcode)) {
                alert('Passcode must be exactly 4 digits.');
                return;
            }

            try {
                const response = await fetch("http://localhost:3000/api/login", {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        phoneNumber: phone,
                        passcode: passcode,
                        role: role
                    })
                });

                const result = await response.json();
                if (response.ok) {
                    alert("Login successful!");
                    window.location.href = role === "customer" ? "/customer-home.html" : "/worker-home.html";
                } else {
                    alert("Login failed: " + result.error);
                }
            } catch (error) {
                console.error('Login error:', error);
                alert("Login failed, please try again.");
            }
        });
    }
}

// Customer Home Page (customer-home.html)
function initializeCustomerHomePage() {
    if (!document.getElementById('workers-container')) return;

    // Check session
    fetch('http://localhost:3000/api/session')
        .then(response => response.json())
        .then(data => {
            if (!data.id || data.role !== 'customer') {
                alert('Please log in to access this page.');
                window.location.href = '/login.html';
            } else {
                loadWorkers(data.id);
                loadPendingRequests(data.id);
                loadConnections(data.id, data.role);
            }
        })
        .catch(error => {
            console.error('Session check error:', error);
            alert('Please log in to access this page.');
            window.location.href = '/login.html';
        });

    const workRequestForm = document.getElementById('work-request-form');
    const workersContainer = document.getElementById('workers-container');
    const pendingRequestsContainer = document.getElementById('pending-requests-list');
    const connectionsContainer = document.getElementById('connections-list');
    const mainContent = document.getElementById('main-content');

    async function loadWorkers(customerId) {
        workRequestForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            console.log('Work request form submitted');
            const workTypeInput = document.getElementById('work-type').value.trim().toLowerCase();
            const workplaceInput = document.getElementById('workplace').value.trim().toLowerCase();
            console.log('Entered work type:', workTypeInput, 'Workplace:', workplaceInput);
            if (!workTypeInput || !workplaceInput) {
                alert('Please enter both work type and workplace.');
                return;
            }

            try {
                console.log('Fetching workers for:', workTypeInput, workplaceInput);
                const response = await fetch(`http://localhost:3000/api/workers/${encodeURIComponent(workTypeInput)}?workplace=${encodeURIComponent(workplaceInput)}`, {
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include'
                });
                console.log('Fetch response status:', response.status);
                const workers = await response.json();
                console.log('Workers data:', workers);
                if (!response.ok) throw new Error(workers.error || 'Failed to fetch workers');

                workersContainer.innerHTML = workers.length > 0 ? workers.map(worker => `
                    <div class="bg-white p-4 rounded-lg shadow-md flex flex-col items-center">
                        <img src="https://placehold.co/100x100" alt="Portrait of ${worker.fullName}" class="rounded-full mb-2" />
                        <h3 class="font-semibold">${worker.fullName}</h3>
                        <p class="text-gray-500">${worker.workField}</p>
                        <p class="text-gray-500">${worker.address}</p>
                        <button data-worker-id="${worker.id}" data-work-type="${workTypeInput}" data-workplace="${workplaceInput}" class="request-button mt-2 bg-black text-white px-4 py-2 rounded">Send Request</button>
                    </div>
                `).join('') : `
                    <div class="bg-white p-4 rounded-lg shadow-md flex flex-col items-center w-full">
                        <p class="text-xl text-gray-500">No workers found for ${workTypeInput} in ${workplaceInput}</p>
                    </div>
                `;
            } catch (error) {
                console.error('Load- Load workers error:', error);
                alert('Failed to load workers: ' + error.message);
            }
        });

        workersContainer.addEventListener('click', async (e) => {
            if (e.target.classList.contains('request-button')) {
                const workerId = parseInt(e.target.dataset.workerId);
                const workType = e.target.dataset.workType;
                const workplace = e.target.dataset.workplace;
                try {
                    const sessionResponse = await fetch('http://localhost:3000/api/session');
                    const sessionData = await sessionResponse.json();
                    if (!sessionResponse.ok) throw new Error(sessionData.error);

                    const response = await fetch('http://localhost:3000/api/jobs', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            customerId: sessionData.id,
                            workerId,
                            workType,
                            workplace
                        })
                    });
                    const result = await response.json();
                    if (!response.ok) throw new Error(result.error);

                    alert('Request sent successfully!');
                    e.target.disabled = true;
                    e.target.textContent = 'Request Sent';
                    loadPendingRequests(sessionData.id);
                } catch (error) {
                    console.error('Send request error:', error);
                    alert('Failed to send request: ' + error.message);
                }
            }
        });
    }

    async function loadPendingRequests(customerId) {
        try {
            const response = await fetch(`http://localhost:3000/api/jobs/customer/${customerId}`, {
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include'
            });
            const jobs = await response.json();
            if (!response.ok) throw new Error(jobs.error || 'Failed to fetch pending requests');

            pendingRequestsContainer.innerHTML = jobs.length > 0 ? jobs.map(job => `
                <div class="bg-gray-100 p-4 rounded-lg mb-4 flex justify-between items-center">
                    <div>
                        <p class="font-semibold">${job.workerName}</p>
                        <p class="text-gray-500">Work: ${job.workType}</p>
                        <p class="text-gray-500">Location: ${job.workplace}</p>
                    </div>
                    <button data-job-id="${job.id}" class="revoke-button bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition duration-300">Revoke Request</button>
                </div>
            `).join('') : `
                <p class="text-gray-500">No pending requests.</p>
            `;
        } catch (error) {
            console.error('Load pending requests error:', error);
            pendingRequestsContainer.innerHTML = '<p class="text-gray-500">Failed to load pending requests.</p>';
        }
    }

    pendingRequestsContainer.addEventListener('click', async (e) => {
        if (e.target.classList.contains('revoke-button')) {
            const jobId = parseInt(e.target.dataset.jobId);
            try {
                const response = await fetch(`http://localhost:3000/api/jobs/${jobId}`, {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include'
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.error);

                alert('Request revoked successfully!');
                e.target.closest('div').remove();
                loadPendingRequests(customerId);
            } catch (error) {
                console.error('Revoke request error:', error);
                alert('Failed to revoke request: ' + error.message);
            }
        }
    });

    async function loadConnections(userId, role) {
        try {
            const response = await fetch(`http://localhost:3000/api/connections/${userId}/${role}`);
            const connections = await response.json();
            if (!response.ok) throw new Error(connections.error);

            connectionsContainer.innerHTML = connections.length > 0 ? connections.map(conn => `
                <div class="bg-gray-100 p-4 rounded-lg mb-4">
                    <p class="font-semibold">${conn.name}</p>
                    <p class="text-gray-500">Work: ${conn.workType}</p>
                    <p class="text-gray-500">Phone: ${conn.phoneNumber}</p>
                    <p class="text-gray-500">Email: ${conn.email}</p>
                    ${role === 'customer' ? `<p class="text-gray-500">Designation: ${conn.workField}</p>` : ''}
                </div>
            `).join('') : `
                <p class="text-gray-500">No accepted connections yet.</p>
            `;
        } catch (error) {
            console.error('Load connections error:', error);
            connectionsContainer.innerHTML = '<p class="text-gray-500">Failed to load connections.</p>';
        }
    }
}

// Worker Home Page (worker-home.html)
function initializeWorkerHomePage() {
    if (!document.getElementById('requests')) return;

    // Check session
    fetch('http://localhost:3000/api/session')
        .then(response => response.json())
        .then(data => {
            if (!data.id || data.role !== 'worker') {
                alert('Please log in to access this page.');
                window.location.href = '/login.html';
            } else {
                loadRequests(data.id);
                loadConnections(data.id, data.role);
            }
        })
        .catch(error => {
            console.error('Session check error:', error);
            alert('Please log in to access this page.');
            window.location.href = '/login.html';
        });

    async function loadRequests(workerId) {
        try {
            const response = await fetch(`http://localhost:3000/api/jobs/worker/${workerId}`);
            const jobs = await response.json();
            const requestsDiv = document.getElementById('requests');
            requestsDiv.innerHTML = jobs.map(job => `
                <div class="request-item flex justify-between items-center mb-4 border border-black p-4 rounded-lg">
                    <div class="flex items-center">
                        <img alt="Profile picture" class="rounded-full mr-4" src="https://placehold.co/50x50"/>
                        <div>
                            <p class="text-lg font-bold">${job.customerName}</p>
                            <p class="text-gray-500">Requested for ${job.workType}</p>
                            <p class="text-gray-500">Location: ${job.workplace}</p>
                        </div>
                    </div>
                    <div class="flex space-x-2">
                        <button class="bg-white text-black border border-black px-4 py-2 rounded-lg accept-button" data-job-id="${job.id}">Accept</button>
                        <button class="bg-black text-white px-4 py-2 rounded-lg decline-button" data-job-id="${job.id}">Decline</button>
                    </div>
                </div>
            `).join('');
            if (jobs.length > 0) {
                document.getElementById('no-requests').classList.add('hidden');
                document.getElementById('requests').classList.remove('hidden');
            }
        } catch (error) {
            console.error('Load requests error:', error);
        }
    }

    async function loadConnections(userId, role) {
        try {
            const response = await fetch(`http://localhost:3000/api/connections/${userId}/${role}`);
            const connections = await response.json();
            if (!response.ok) throw new Error(connections.error);

            const connectionsContainer = document.getElementById('connections-list');
            connectionsContainer.innerHTML = connections.length > 0 ? connections.map(conn => `
                <div class="bg-gray-100 p-4 rounded-lg mb-4">
                    <p class="font-semibold">${conn.name}</p>
                    <p class="text-gray-500">Work: ${conn.workType}</p>
                    <p class="text-gray-500">Phone: ${conn.phoneNumber}</p>
                    <p class="text-gray-500">Email: ${conn.email}</p>
                </div>
            `).join('') : `
                <p class="text-gray-500">No accepted connections yet.</p>
            `;
        } catch (error) {
            console.error('Load connections error:', error);
            document.getElementById('connections-list').innerHTML = '<p class="text-gray-500">Failed to load connections.</p>';
        }
    }

    async function handleAccept(button) {
        const jobId = button.dataset.jobId;
        try {
            await fetch(`http://localhost:3000/api/jobs/${jobId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'accepted' })
            });
            const parentDiv = button.closest('.request-item');
            parentDiv.innerHTML = `
                <div class="flex items-center">
                    <i class="fas fa-check text-black mr-2"></i>
                    <p class="text-lg font-bold text-black">Accepted</p>
                </div>
            `;
            // Reload connections
            const sessionResponse = await fetch('http://localhost:3000/api/session');
            const sessionData = await sessionResponse.json();
            loadConnections(sessionData.id, sessionData.role);
        } catch (error) {
            console.error('Accept job error:', error);
        }
    }

    async function handleDecline(button) {
        const jobId = button.dataset.jobId;
        try {
            await fetch(`http://localhost:3000/api/jobs/${jobId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'declined' })
            });
            const parentDiv = button.closest('.request-item');
            parentDiv.innerHTML = `
                <div class="flex items-center">
                    <i class="fas fa-times text-black mr-2"></i>
                    <p class="text-lg font-bold text-black">Declined</p>
                </div>
            `;
            setTimeout(() => { parentDiv.style.display = 'none'; }, 3000);
        } catch (error) {
            console.error('Decline job error:', error);
        }
    }

    const requestsDiv = document.getElementById('requests');
    requestsDiv.addEventListener('click', function(e) {
        const target = e.target;
        if (target.classList.contains('accept-button')) {
            console.log('Accept button clicked');
            handleAccept(target);
        } else if (target.classList.contains('decline-button')) {
            console.log('Decline button clicked');
            handleDecline(target);
        }
    });
}

// Shared Profile Modal Logic (customer-home.html, worker-home.html)
function initializeProfileModal() {
    const profileButton = document.getElementById('profile-button');
    const profileModal = document.getElementById('profile-modal');
    const logoutButton = document.querySelectorAll('#logout-button, #logout-button-footer');
    const accountModal = document.getElementById('account-modal');
    const logoutConfirmButton = document.getElementById('logout-confirm-button');
    const deleteAccountButton = document.getElementById('delete-account-button');
    const cancelButton = document.getElementById('cancel-button');
    const deleteConfirmModal = document.getElementById('delete-confirm-modal');
    const deleteConfirmFinalButton = document.getElementById('delete-confirm-final-button');
    const deleteCancelButton = document.getElementById('delete-cancel-button');
    const homeButton = document.querySelectorAll('.home-button');
    const editButton = document.getElementById('edit-button');
    const saveButton = document.getElementById('save-button');
    const profileFields = document.querySelectorAll('.profile-field');
    const profileImage = document.getElementById('profile-image');
    const profileImageInput = document.getElementById('profile-image-input');
    const chooseFileButton = document.getElementById('choose-file-button');
    const cropperContainer = document.getElementById('cropper-container');
    const cropperImage = document.getElementById('cropper-image');
    const cropButton = document.getElementById('crop-button');
    const togglePasscodeButton = document.getElementById('toggle-passcode');

    let cropper = null;
    let croppedImageData = null;
    let lastPage = 'home';

    async function loadProfileData() {
        try {
            const response = await fetch('http://localhost:3000/api/session');
            const sessionData = await response.json();
            if (!response.ok) throw new Error(sessionData.error);

            const { id, role } = sessionData;
            const profileResponse = await fetch(`http://localhost:3000/api/profile/${id}/${role}`);
            const profileData = await profileResponse.json();
            if (!profileResponse.ok) throw new Error(profileData.error);

            document.getElementById('profile-name').value = profileData.fullName || '';
            document.getElementById('profile-email').value = profileData.email || '';
            document.getElementById('profile-aadhar').value = profileData.aadharNumber || '';
            document.getElementById('profile-phone').value = profileData.phoneNumber || '';
            document.getElementById('profile-address').value = profileData.address || '';
            document.getElementById('profile-passcode').value = profileData.passcode || '';
            if (role === 'worker' && document.getElementById('profile-work')) {
                document.getElementById('profile-work').value = profileData.workField || '';
            }
        } catch (error) {
            console.error('Load profile error:', error);
            alert('Failed to load profile data: ' + error.message);
            window.location.href = '/login.html';
        }
    }

    function setActiveButton(activeButton) {
        document.querySelectorAll('.footer-button').forEach(btn => {
            btn.classList.remove('active');
        });
        activeButton.classList.add('active');
    }

    if (document.getElementById('requests')) {
        setActiveButton(document.querySelector('.home-button'));
    }

    profileButton.addEventListener('click', function(e) {
        e.preventDefault();
        console.log('Profile button clicked (main footer)');
        setActiveButton(profileButton);
        profileModal.classList.remove('hidden');
        accountModal.classList.add('hidden');
        deleteConfirmModal.classList.add('hidden');
        document.getElementById('main-content').classList.add('hidden');
        loadProfileData();
    });

    logoutButton.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('Logout button clicked');
            setActiveButton(button);
            lastPage = button.id === 'logout-button' ? 'home' : 'profile';
            accountModal.classList.remove('hidden');
            deleteConfirmModal.classList.add('hidden');
            if (lastPage === 'home') {
                document.getElementById('main-content').classList.remove('hidden');
                profileModal.classList.add('hidden');
            } else {
                profileModal.classList.remove('hidden');
                document.getElementById('main-content').classList.add('hidden');
            }
        });
    });

    logoutConfirmButton.addEventListener('click', async function() {
        try {
            await fetch('http://localhost:3000/api/logout', { method: 'POST' });
            alert('Logged out successfully');
            window.location.href = '/index.html';
        } catch (error) {
            console.error('Logout error:', error);
            alert('Failed to log out, please try again.');
        }
    });

    deleteAccountButton.addEventListener('click', function() {
        console.log('Delete account button clicked');
        deleteConfirmModal.classList.remove('hidden');
        accountModal.classList.add('hidden');
    });

    deleteConfirmFinalButton.addEventListener('click', async function() {
        try {
            const response = await fetch('http://localhost:3000/api/session');
            const sessionData = await response.json();
            if (!response.ok) throw new Error(sessionData.error);

            const { id, role } = sessionData;
            const deleteResponse = await fetch(`http://localhost:3000/api/profile/${id}/${role}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' }
            });
            const result = await deleteResponse.json();
            if (!deleteResponse.ok) throw new Error(result.error);

            alert('Your account has been deleted successfully');
            window.location.href = '/index.html';
        } catch (error) {
            console.error('Delete account error:', error);
            alert('Failed to delete account: ' + error.message);
        }
    });

    deleteCancelButton.addEventListener('click', function() {
        console.log('Delete account cancelled');
        deleteConfirmModal.classList.add('hidden');
        accountModal.classList.remove('hidden');
        if (lastPage === 'home') {
            document.getElementById('main-content').classList.remove('hidden');
            profileModal.classList.add('hidden');
            setActiveButton(document.querySelector('#logout-button'));
        } else {
            profileModal.classList.remove('hidden');
            document.getElementById('main-content').classList.add('hidden');
            setActiveButton(document.getElementById('logout-button-footer'));
        }
    });

    cancelButton.addEventListener('click', function() {
        console.log('Modal cancelled');
        accountModal.classList.add('hidden');
        deleteConfirmModal.classList.add('hidden');
        if (lastPage === 'home') {
            document.getElementById('main-content').classList.remove('hidden');
            profileModal.classList.add('hidden');
            setActiveButton(document.querySelector('.home-button'));
        } else {
            profileModal.classList.remove('hidden');
            document.getElementById('main-content').classList.add('hidden');
            setActiveButton(document.getElementById('profile-button') || document.getElementById('profile-button-footer'));
        }
    });

    homeButton.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('Home button clicked');
            setActiveButton(button);
            profileModal.classList.add('hidden');
            accountModal.classList.add('hidden');
            deleteConfirmModal.classList.add('hidden');
            document.getElementById('main-content').classList.remove('hidden');
            if (cropper) {
                cropper.destroy();
                cropper = null;
                cropperContainer.style.display = 'none';
                profileImage.style.display = 'block';
            }
        });
    });

    editButton.addEventListener('click', function() {
        profileFields.forEach(field => {
            field.removeAttribute('disabled');
        });
        chooseFileButton.classList.remove('hidden');
        togglePasscodeButton.classList.remove('hidden');
        editButton.classList.add('hidden');
        saveButton.classList.remove('hidden');
    });

    saveButton.addEventListener('click', async function() {
        try {
            const response = await fetch('http://localhost:3000/api/session');
            const sessionData = await response.json();
            if (!response.ok) throw new Error(sessionData.error);

            const { id, role } = sessionData;
            const passcode = document.getElementById('profile-passcode').value.trim();
            if (!passcode) {
                alert('Passcode is required.');
                return;
            }
            if (!/^\d{4}$/.test(passcode)) {
                alert('Passcode must be exactly 4 digits.');
                return;
            }

            profileFields.forEach(field => {
                field.setAttribute('disabled', 'true');
            });
            chooseFileButton.classList.add('hidden');
            togglePasscodeButton.classList.add('hidden');
            editButton.classList.remove('hidden');
            saveButton.classList.add('hidden');

            if (croppedImageData) {
                profileImage.src = croppedImageData;
                croppedImageData = null;
            }

            const profileDetails = {
                id,
                role,
                fullName: document.getElementById('profile-name').value,
                email: document.getElementById('profile-email').value,
                aadharNumber: document.getElementById('profile-aadhar').value,
                phoneNumber: document.getElementById('profile-phone').value,
                address: document.getElementById('profile-address').value,
                passcode,
                ...(role === 'worker' && { workField: document.getElementById('profile-work')?.value })
            };

            const updateResponse = await fetch('http://localhost:3000/api/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(profileDetails)
            });
            const result = await updateResponse.json();
            if (!updateResponse.ok) throw new Error(result.error);

            alert('Profile updated successfully');
        } catch (error) {
            console.error('Profile update error:', error);
            alert('Failed to update profile: ' + error.message);
        }

        if (cropper) {
            cropper.destroy();
            cropper = null;
            cropperContainer.style.display = 'none';
            profileImage.style.display = 'block';
        }
    });

    profileImageInput.addEventListener('change', function(event) {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                cropperImage.src = e.target.result;
                profileImage.style.display = 'none';
                cropperContainer.style.display = 'block';
                if (cropper) {
                    cropper.destroy();
                }
                cropper = new Cropper(cropperImage, {
                    aspectRatio: 1,
                    viewMode: 1,
                    autoCropArea: 0.8,
                    responsive: true
                });
                cropButton.classList.remove('hidden');
            };
            reader.readAsDataURL(file);
        }
    });

    chooseFileButton.addEventListener('click', function() {
        profileImageInput.click();
    });

    cropButton.addEventListener('click', function() {
        if (cropper) {
            const canvas = cropper.getCroppedCanvas({
                width: 150,
                height: 150
            });
            croppedImageData = canvas.toDataURL('image/png');
            profileImage.src = croppedImageData;
            cropper.destroy();
            cropper = null;
            cropperContainer.style.display = 'none';
            profileImage.style.display = 'block';
            cropButton.classList.add('hidden');
            saveButton.classList.remove('hidden');
        }
    });

    togglePasscodeButton.addEventListener('click', function(e) {
        e.preventDefault();
        const passcodeField = document.getElementById('profile-passcode');
        const icon = togglePasscodeButton.querySelector('i');
        if (passcodeField.type === 'password') {
            passcodeField.type = 'text';
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        } else {
            passcodeField.type = 'password';
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    });

    document.addEventListener('click', function(e) {
        if (e.target.closest('#profile-button-footer')) {
            e.preventDefault();
            console.log('Profile button clicked (modal footer)');
            const profileButtonFooter = document.getElementById('profile-button-footer');
            setActiveButton(profileButtonFooter);
            profileModal.classList.remove('hidden');
            accountModal.classList.add('hidden');
            deleteConfirmModal.classList.add('hidden');
            document.getElementById('main-content').classList.add('hidden');
            loadProfileData();
        }
    });
}

// Initialize all page-specific functionality
document.addEventListener('DOMContentLoaded', function() {
    initializeGoogleTranslate();
    initializeSignupPage();
    initializeLoginPage();
    initializeCustomerHomePage();
    initializeWorkerHomePage();
    initializeProfileModal();
});