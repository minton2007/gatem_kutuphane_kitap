// js/app.js

// 🚨🚨 WEB UYGULAMASI FIREBASE AYARLARI 🚨🚨
const firebaseConfig = {
    apiKey: "AIzaSyBwW3usqWwyTOORQuQufY2baaxJyjKR-wYc",
    authDomain: "gatem-kutuphane-3a7b2.firebaseapp.com",
    databaseURL: "https://gatem-kutuphane-3a7b2-default-rtdb.firebaseio.com",
    projectId: "gatem-kutuphane-3a7b2",
    storageBucket: "gatem-kutuphane-3a7b2.appspot.com",
    messagingSenderId: "257621248830",
    appId: "1:257621248830:web:52d55293d287c60606aeaf",
    measurementId: "G-3MLL89VFYC"
};
// 🚨🚨 ANAHTARLAR BAŞARIYLA YERLEŞTİRİLDİ 🚨🚨

// Firebase'i Başlat
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// --- AUTHENTICATION (KİMLİK DOĞRULAMA) ---

function handleLogin() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    auth.signInWithEmailAndPassword(email, password)
        .then(() => {
            alert('Giriş başarılı!');
        })
        .catch((error) => {
            alert('Hata: ' + error.message);
        });
}

function handleRegister() {
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;

    auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            db.collection("users").doc(userCredential.user.uid).set({
                email: email,
                role: 'kullanici' 
            });
            alert('Kayıt başarılı! Lütfen giriş yapın.');
        })
        .catch((error) => {
            alert('Hata: ' + error.message);
        });
}

function handleLogout() {
    auth.signOut().then(() => {
        window.location.href = "index.html"; 
    }).catch((error) => {
        console.error("Çıkış hatası:", error);
    });
}

// --- DURUM KONTROLÜ VE YETKİLENDİRME ---

auth.onAuthStateChanged(async (user) => {
    const authStatus = document.getElementById('auth-status');
    const loginForm = document.getElementById('login-section');
    const registerForm = document.getElementById('register-section');
    const adminLink = document.getElementById('admin-link');
    const logoutBtn = document.getElementById('logout-btn');

    if (user) {
        if (loginForm) loginForm.style.display = 'none';
        if (registerForm) registerForm.style.display = 'none';
        authStatus.innerHTML = `Hoş Geldiniz, <b>${user.email}</b>`;
        logoutBtn.style.display = 'inline-block';

        const userDoc = await db.collection("users").doc(user.uid).get();
        const role = userDoc.data()?.role || 'kullanici';

        if (role === 'admin') {
            if (adminLink) adminLink.style.display = 'inline-block';
        } else {
            if (adminLink) adminLink.style.display = 'none';
        }

    } else {
        if (loginForm) loginForm.style.display = 'block';
        if (registerForm) registerForm.style.display = 'block';
        authStatus.innerHTML = `Lütfen Giriş Yapın veya Kayıt Olun.`;
        if (logoutBtn) logoutBtn.style.display = 'none';
        if (adminLink) adminLink.style.display = 'none';
    }
    
    // KATALOG HER ZAMAN YÜKLENİR
    const catalogContainer = document.getElementById('catalog-container');
    if (catalogContainer) {
        loadBooks(catalogContainer);
    }
});


// --- FIRESTORE İŞLEMLERİ (KİTAP LİSTELEME - HERKES GÖRÜR) ---

function loadBooks(container) {
    if (!container) return;

    container.innerHTML = 'Kitaplar yükleniyor...';
    
    db.collection("books").onSnapshot((querySnapshot) => {
        let html = `
            <h3>Gazi MTAL Kitap Kataloğu</h3>
            <table style="width: 100%;">
                <thead>
                    <tr style="background-color: #eee;">
                        <th>Kitap Adı</th>
                        <th>Yazar</th>
                        <th style="text-align: center;">Mevcut Kopya</th>
                    </tr>
                </thead>
                <tbody>`;

        if (querySnapshot.empty) {
            html += `<tr><td colspan="3" style="text-align: center;">Kayıtlı kitap bulunamadı.</td></tr>`;
        } else {
            querySnapshot.forEach((doc) => {
                const book = doc.data();
                const status = book.availableCopies > 0 
                    ? `<span style="color: green; font-weight: bold;">${book.availableCopies}</span>`
                    : `<span style="color: red; font-weight: bold;">0</span>`;

                html += `
                    <tr>
                        <td>${book.title}</td>
                        <td>${book.author}</td>
                        <td style="text-align: center;">${status}</td>
                    </tr>`;
            });
        }
        
        html += `</tbody></table>`;
        container.innerHTML = html;
    }, (error) => {
        container.innerHTML = 'Kitaplar yüklenirken hata oluştu: ' + error;
    });
}


// --- ADMIN PANELİ İŞLEMLERİ (YALNIZCA ADMIN.HTML'DE KULLANILIR) ---

function addBook() {
    const title = document.getElementById('add-title').value;
    const author = document.getElementById('add-author').value;
    const isbn = document.getElementById('add-isbn').value;
    const copies = parseInt(document.getElementById('add-copies').value);
    
    if (!auth.currentUser) {
        alert("Giriş yapmalısınız!");
        return;
    }
    
    db.collection("books").add({
        title: title,
        author: author,
        isbn: isbn,
        totalCopies: copies,
        availableCopies: copies 
    }).then(() => {
        alert("Kitap başarıyla eklendi!");
        document.getElementById('add-title').value = '';
        document.getElementById('add-author').value = '';
        document.getElementById('add-isbn').value = '';
        document.getElementById('add-copies').value = '';
    }).catch((error) => {
        alert("Hata: Kitap eklenemedi. Yetkiniz yok veya bir hata oluştu.");
        console.error("Hata:", error);
    });
}

function deleteBook(docId) {
    if (!auth.currentUser) {
        alert("Giriş yapmalısınız!");
        return;
    }

    if (!confirm("Bu kitabı silmek istediğinizden emin misiniz?")) return;

    db.collection("books").doc(docId).delete().then(() => {
        alert("Kitap başarıyla silindi!");
    }).catch((error) => {
        console.error("Silme hatası:", error);
        alert("Hata: Silinemedi. Yetkinizi kontrol edin.");
    });
}