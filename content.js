// Specific logic for Kinerja BKN
console.log("Kinerja BKN Extension Loaded - v1.2");

// Check if we're on an atasan penilaian page
function isAtasanPage() {
    const path = window.location.pathname;
    // Pattern: /skp/{skp_id}/skp_bawahan/{bawahan_id}
    const parts = path.split('/');
    return parts.length >= 5 && parts[1] === 'skp' && parts[3] === 'skp_bawahan';
}

// Check if we're on a bawahan SKP page (NOT atasan page)
function isBawahanSkpPage() {
    const path = window.location.pathname;
    const parts = path.split('/');
    // Pattern: /skp/{skp_id} (exactly 3 parts)
    return parts.length === 3 && parts[1] === 'skp' && parts[2] && !isAtasanPage();
}

// Get SKP ID from bawahan page URL
function getSkpIdFromUrl() {
    const path = window.location.pathname;
    const parts = path.split('/');
    if (parts.length >= 3 && parts[1] === 'skp') {
        return parts[2];
    }
    return null;
}

// Get both SKP IDs from atasan page URL
function getAtasanSkpIds() {
    const path = window.location.pathname;
    // Pattern: /skp/{skp_id}/skp_bawahan/{bawahan_id}
    const parts = path.split('/');
    if (parts.length >= 5 && parts[1] === 'skp' && parts[3] === 'skp_bawahan') {
        return {
            skpId: parts[2],
            bawahanId: parts[4]
        };
    }
    return null;
}

// Check if we're on an eviden page
function isEvidenPage() {
    const path = window.location.pathname;
    // Pattern: /skp/{skp_id}/penilaian/{tahun}-{penilaian_id}/eviden
    const parts = path.split('/');
    return parts.length >= 5 && parts[1] === 'skp' && parts[3] === 'penilaian' && parts[5] === 'eviden';
}

// Get IDs from eviden page URL
function getEvidenIds() {
    const path = window.location.pathname;
    // Pattern: /skp/{skp_id}/penilaian/{tahun}-{penilaian_id}/eviden
    const parts = path.split('/');
    if (parts.length >= 5 && parts[1] === 'skp' && parts[3] === 'penilaian') {
        // parts[4] is "{tahun}-{penilaian_id}"
        const penilaianPart = parts[4];
        return {
            skpId: parts[2],
            penilaianId: penilaianPart // Keep full "2025-xxxx" format
        };
    }
    return null;
}

// Check if we're on a feedback_bawahan page (atasan giving feedback)
function isFeedbackBawahanPage() {
    const path = window.location.pathname;
    // Pattern: /skp/{skp_id}/penilaian/{tahun}-{penilaian_id}/feedback_bawahan
    const parts = path.split('/');
    return parts.length >= 6 && parts[1] === 'skp' && parts[3] === 'penilaian' && parts[5] === 'feedback_bawahan';
}

// Get IDs from feedback_bawahan page URL
function getFeedbackBawahanIds() {
    const path = window.location.pathname;
    // Pattern: /skp/{skp_id}/penilaian/{tahun}-{penilaian_id}/feedback_bawahan
    const parts = path.split('/');
    if (parts.length >= 5 && parts[1] === 'skp' && parts[3] === 'penilaian') {
        return {
            skpId: parts[2],
            penilaianId: parts[4] // Keep full "2025-xxxx" format
        };
    }
    return null;
}

// Check if we're on a rencana_aksi page
function isRencanaAksiPage() {
    const path = window.location.pathname;
    // Pattern: /skp/{skp_id}/penilaian/{tahun}-{penilaian_id}/rencana_aksi
    const parts = path.split('/');
    return parts.length >= 6 && parts[1] === 'skp' && parts[3] === 'penilaian' && parts[5] === 'rencana_aksi';
}

// Get IDs from rencana_aksi page URL
function getRencanaAksiIds() {
    const path = window.location.pathname;
    const parts = path.split('/');
    if (parts.length >= 5 && parts[1] === 'skp' && parts[3] === 'penilaian') {
        return {
            skpId: parts[2],
            penilaianId: parts[4]
        };
    }
    return null;
}

// Helper to get cookie value by name
function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) {
        return decodeURIComponent(parts.pop().split(';').shift());
    }
    return null;
}

// Helper to get Authorization token from storage
function getAuthToken() {
    // Try different possible storage keys
    const possibleKeys = [
        'token',
        'access_token',
        'auth_token',
        'bearerToken',
        'authToken',
        'kinerja_token',
        'si-kinerja-token'
    ];

    // Check localStorage
    for (const key of possibleKeys) {
        const token = localStorage.getItem(key);
        if (token) {
            console.log(`Found token in localStorage with key: ${key}`);
            return token;
        }
    }

    // Check sessionStorage
    for (const key of possibleKeys) {
        const token = sessionStorage.getItem(key);
        if (token) {
            console.log(`Found token in sessionStorage with key: ${key}`);
            return token;
        }
    }

    // If not found, log all storage keys for debugging
    console.warn("Auth token not found. Available localStorage keys:", Object.keys(localStorage));
    console.warn("Available sessionStorage keys:", Object.keys(sessionStorage));

    return null;
}

async function fetchData(skpId) {
    const url = `https://kinerja.bkn.go.id/api/skp/${skpId}?master=1`;

    // Get XSRF token from cookie
    const xsrfToken = getCookie('XSRF-TOKEN');

    // Get Authorization token from storage
    const authToken = getAuthToken();

    const headers = {
        'Accept': 'application/json',
        'Accept-Language': 'en-GB,en-US;q=0.9,en;q=0.8',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
        'Sec-Fetch-Dest': 'empty',
        'Sec-Fetch-Mode': 'cors',
        'Sec-Fetch-Site': 'same-origin',
    };

    // Add XSRF token if available
    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    // Add Authorization Bearer token if available
    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
        console.log("Authorization header added");
    } else {
        console.warn("No Authorization token found - API call may fail");
    }

    console.log("Request headers:", headers);

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: headers,
            credentials: 'include', // This includes cookies with the request
            mode: 'cors',
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Failed to fetch data:", error);
        return null;
    }
}

// Fetch atasan/penilaian data
async function fetchAtasanData(skpId, bawahanId) {
    const url = `https://kinerja.bkn.go.id/api/skp/${skpId}/skp_bawahan/${bawahanId}`;

    const xsrfToken = getCookie('XSRF-TOKEN');
    const authToken = getAuthToken();

    const headers = {
        'Accept': 'application/json',
        'Accept-Language': 'en-GB,en-US;q=0.9,en;q=0.8',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
        'Sec-Fetch-Dest': 'empty',
        'Sec-Fetch-Mode': 'cors',
        'Sec-Fetch-Site': 'same-origin',
    };

    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: headers,
            credentials: 'include',
            mode: 'cors',
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Failed to fetch atasan data:", error);
        return null;
    }
}

// Predefined ekspektasi for each ref_perilaku_id
const PERILAKU_EKSPEKTASI = {
    '1': 'Menunjukkan kinerja maksimal terhadap tugasnya',
    '2': 'Menjadi role model/panutan dalam menjunjung komitmen dan integritas pegawai di lingkungan kerjanya',
    '3': 'Bersedia untuk mengajarkan pengetahuan dan keterampilan yang dimiliki kepada orang lain',
    '4': 'Selalu siap memberi bantuan dengan atau tanpa harus diminta kepada teman sejawat atau pihak yang membutuhkan',
    '5': 'Mengutamakan kepentingan organisasi diatas kepentingan pribadi atau kelompok dan melaksanakan instruksi atau tugas dari atasan dengan sungguh-sungguh dan penuh tanggung jawab',
    '6': 'Mengimplentasikan perkembangan teknologi untuk memperbaiki metode dan proses kerja',
    '7': 'Aktif berpartisipasi sesuai keahliannya pada unit kerja'
};

// Update single perilaku feedback
async function updatePerilakuFeedback(skpId, bawahanId, perilaku) {
    const authToken = getAuthToken();
    const xsrfToken = getCookie('XSRF-TOKEN');

    const ekspektasi = PERILAKU_EKSPEKTASI[perilaku.ref_perilaku_id];

    if (!ekspektasi) {
        console.warn(`No ekspektasi found for ref_perilaku_id: ${perilaku.ref_perilaku_id}`);
        return null;
    }

    const payload = {
        skp_perilaku_id: perilaku.skp_perilaku_id,
        ref_perilaku_id: perilaku.ref_perilaku_id,
        ekspektasi: ekspektasi
    };

    const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
    };

    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    try {
        const response = await fetch(`https://kinerja.bkn.go.id/api/skp/${skpId}/skp_bawahan/${bawahanId}/perilaku/${perilaku.skp_perilaku_id}`, {
            method: 'PUT',
            headers: headers,
            credentials: 'include',
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
        }

        const result = await response.json();
        console.log(`Perilaku ${perilaku.ref_perilaku_id} updated successfully:`, result);
        return result;
    } catch (error) {
        console.error(`Failed to update perilaku ${perilaku.ref_perilaku_id}:`, error);
        throw error;
    }
}

// Update all perilaku feedbacks
async function updateAllPerilakuFeedbacks(skpId, bawahanId, perilakuList) {
    const results = [];

    for (const perilaku of perilakuList) {
        try {
            const result = await updatePerilakuFeedback(skpId, bawahanId, perilaku);
            results.push(result);
        } catch (error) {
            console.error(`Failed to update perilaku ${perilaku.ref_perilaku_id}:`, error);
            // Continue with other perilaku even if one fails
        }
    }

    return results;
}

// Fetch eviden data
async function fetchEvidenData(skpId, penilaianId) {
    const url = `https://kinerja.bkn.go.id/api/skp/${skpId}/penilaian/${penilaianId}/eviden?master=1`;

    const xsrfToken = getCookie('XSRF-TOKEN');
    const authToken = getAuthToken();

    const headers = {
        'Accept': 'application/json',
        'Accept-Language': 'en-GB,en-US;q=0.9,en;q=0.8',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
        'Sec-Fetch-Dest': 'empty',
        'Sec-Fetch-Mode': 'cors',
        'Sec-Fetch-Site': 'same-origin',
    };

    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: headers,
            credentials: 'include',
            mode: 'cors',
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Failed to fetch eviden data:", error);
        return null;
    }
}

// POST bukti dukung (evidence)
async function postBuktiDukung(skpId, penilaianId, indikator, driveLink) {
    const authToken = getAuthToken();
    const xsrfToken = getCookie('XSRF-TOKEN');

    const payload = {
        mode: "add",
        eviden: "Dokumentasi Kegiatan",
        bukti_eviden: driveLink,
        bagian: indikator.bagian || "individu",
        skp_id: skpId,
        skp_indikator_id: indikator.id,
        skp_eviden_id: null
    };

    const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
    };

    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    try {
        const response = await fetch(`https://kinerja.bkn.go.id/api/skp/${skpId}/penilaian/${penilaianId}/eviden`, {
            method: 'POST',
            headers: headers,
            credentials: 'include',
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
        }

        const result = await response.json();
        console.log(`Bukti dukung for indikator ${indikator.id} added successfully:`, result);
        return result;
    } catch (error) {
        console.error(`Failed to add bukti dukung for indikator ${indikator.id}:`, error);
        throw error;
    }
}

// PUT realisasi
async function putRealisasi(skpId, penilaianId, indikator) {
    const authToken = getAuthToken();
    const xsrfToken = getCookie('XSRF-TOKEN');

    // Determine sumber_data based on aspek
    let sumberData = "Dokumen hasil pekerjaan"; // Default for kuantitas and kualitas
    if (indikator.aspek === 'waktu') {
        sumberData = "waktu kegiatan";
    }

    const payload = {
        realisasi: indikator.target, // Use target as realisasi
        sumber_data: sumberData,
        bagian: indikator.bagian || "individu",
        skp_id: skpId,
        skp_indikator_id: indikator.id,
        skp_penilaian_id: indikator.realisasi?.skp_penilaian_id || null
    };

    const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
    };

    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    try {
        const response = await fetch(`https://kinerja.bkn.go.id/api/skp/${skpId}/penilaian/${penilaianId}/realisasi/${indikator.id}`, {
            method: 'PUT',
            headers: headers,
            credentials: 'include',
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
        }

        const result = await response.json();
        console.log(`Realisasi for indikator ${indikator.id} updated successfully:`, result);
        return result;
    } catch (error) {
        console.error(`Failed to update realisasi for indikator ${indikator.id}:`, error);
        throw error;
    }
}

// Fetch rekap bawahan for feedback
async function fetchRekapBawahan(skpId, penilaianId) {
    const url = `https://kinerja.bkn.go.id/api/skp/${skpId}/penilaian/${penilaianId}/rekap_bawahan`;

    const xsrfToken = getCookie('XSRF-TOKEN');
    const authToken = getAuthToken();

    const headers = {
        'Accept': 'application/json',
        'Accept-Language': 'en-GB,en-US;q=0.9,en;q=0.8',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
    };

    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: headers,
            credentials: 'include',
            mode: 'cors',
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Failed to fetch rekap bawahan:", error);
        return null;
    }
}

// Fetch eviden bawahan for feedback (from atasan perspective)
async function fetchEvidenBawahan(atasanSkpId, penilaianId, bawahanSkpId) {
    const url = `https://kinerja.bkn.go.id/api/skp/${atasanSkpId}/penilaian/${penilaianId}/eviden_bawahan/${bawahanSkpId}`;

    const xsrfToken = getCookie('XSRF-TOKEN');
    const authToken = getAuthToken();

    const headers = {
        'Accept': 'application/json',
        'Accept-Language': 'en-GB,en-US;q=0.9,en;q=0.8',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
    };

    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: headers,
            credentials: 'include',
            mode: 'cors',
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Failed to fetch eviden bawahan:", error);
        return null;
    }
}

// Predefined feedback for kinerja (indikator) based on aspek
const FEEDBACK_KINERJA = {
    'kuantitas': 'Bagus, sudah amat baik, pertahankan👍',
    'kualitas': 'Bagus, mutu sesuai ekspektasi saya, pertahankan tahun depan👍',
    'waktu': 'Waktu pelaksanaan kegiatan sesuai ekspektasi, pertahankan tahun depan👍'
};

// Predefined feedback for perilaku based on ref_perilaku_id
const FEEDBACK_PERILAKU = {
    '1': 'selalu menanyakan hal apa yang bisa diimprove👍',
    '2': 'berani berterus terang dan mengakui kesalahan terlihat ketika ada komplain dari Perangkat Daerah yang bersangkutan dengan tanggung jawab mengakui kesalahan dan segera merespon dengan cepat komplain tersebut 👍',
    '3': 'ketika deliver tugas dari pimpinan selalu mengupayakan yang terbaik terlihat dari minimnya kesalahan dan perbaikan tugas yang diserahkan👍',
    '4': 'ketika menerima tamu dari Perangkat Daerah untuk konsultasi dilayani dengan baik👍',
    '5': 'selalu siap kapanpun pimpinan membutuhkan terlihat dari ketika ada arahan yang mendadak maka yang bersangkutan siap membantu pimpinan meskipun di luar jam kerja 👍',
    '6': 'semangat untuk mempelajari hal baru terlihat dari meskipun yang bersangkutan terhitung baru pada unit kerja ini, namun bisa beradaptasi dengan cepat👍',
    '7': 'Sangat terbuka terhadap masukan dari teman sejawat karena ketika dialog selalu 2 arah👍'
};

// POST feedback (for both kinerja and perilaku)
async function postFeedback(atasanSkpId, penilaianId, bawahanSkpId, indikatorId, feedback, jenis, bagian = "individu") {
    const authToken = getAuthToken();
    const xsrfToken = getCookie('XSRF-TOKEN');

    const payload = {
        mode: "add",
        feedback: feedback,
        bagian: bagian,
        skp_id: bawahanSkpId,
        skp_indikator_id: indikatorId,
        skp_feedback_id: null,
        jenis: jenis // "kinerja" or "perilaku"
    };

    const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
    };

    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    try {
        const response = await fetch(`https://kinerja.bkn.go.id/api/skp/${atasanSkpId}/penilaian/${penilaianId}/eviden_bawahan/${bawahanSkpId}/feedback`, {
            method: 'POST',
            headers: headers,
            credentials: 'include',
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
        }

        const result = await response.json();
        console.log(`Feedback ${jenis} for indikator ${indikatorId} posted successfully:`, result);
        return result;
    } catch (error) {
        console.error(`Failed to post feedback ${jenis} for indikator ${indikatorId}:`, error);
        throw error;
    }
}

// Fetch rencana aksi data
async function fetchRencanaAksi(skpId, penilaianId) {
    const url = `https://kinerja.bkn.go.id/api/skp/${skpId}/penilaian/${penilaianId}/rencana_aksi`;

    const xsrfToken = getCookie('XSRF-TOKEN');
    const authToken = getAuthToken();

    const headers = {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
    };

    if (xsrfToken) headers['X-XSRF-TOKEN'] = xsrfToken;
    if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: headers,
            credentials: 'include',
            mode: 'cors',
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error("Failed to fetch rencana aksi:", error);
        return null;
    }
}

// POST rencana aksi
async function postRencanaAksi(skpId, penilaianId, rhkId, deskripsi, target, bagian = "individu") {
    const authToken = getAuthToken();
    const xsrfToken = getCookie('XSRF-TOKEN');

    const payload = {
        mode: "add",
        bagian: bagian,
        skp_rhk_id: rhkId,
        deskripsi: deskripsi,
        target: target,
        is_trajectory: null,
        target_renaksi: null,
        satuan_renaksi: null,
        skp_indikator_id: null
    };

    const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
    };

    if (xsrfToken) headers['X-XSRF-TOKEN'] = xsrfToken;
    if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

    try {
        const response = await fetch(`https://kinerja.bkn.go.id/api/skp/${skpId}/penilaian/${penilaianId}/rencana_aksi`, {
            method: 'POST',
            headers: headers,
            credentials: 'include',
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
        }

        const result = await response.json();
        console.log(`Rencana aksi for RHK ${rhkId} posted successfully:`, result);
        return result;
    } catch (error) {
        console.error(`Failed to post rencana aksi for RHK ${rhkId}:`, error);
        throw error;
    }
}

// Convert passive verb (di-) to active verb (me-)
function convertDiToMe(word) {
    if (!word.startsWith('di')) return word;
    const root = word.substring(2);
    const firstChar = root.charAt(0).toLowerCase();

    if ('aiueo'.includes(firstChar)) {
        return 'meng' + root; // dianalisis → menganalisis, dievaluasi → mengevaluasi
    } else if ('bf'.includes(firstChar)) {
        return 'mem' + root; // dibahas → membahas
    } else if ('cdj'.includes(firstChar)) {
        return 'men' + root; // dicatat → mencatat
    } else if (firstChar === 'p') {
        return 'mem' + root; // diperbaiki → memperbaiki
    } else if (firstChar === 't') {
        return 'men' + root; // ditentukan → menentukan
    } else if (firstChar === 's') {
        return 'meny' + root.substring(1); // disusun → menyusun, disiapkan → menyiapkan
    } else if ('ghk'.includes(firstChar)) {
        return 'meng' + root; // dikaji → mengkaji
    } else if ('lmnrwy'.includes(firstChar)) {
        return 'me' + root; // dilaksanakan → melaksanakan, dirumuskan → merumuskan
    }
    return 'me' + root;
}

// Generate rencana aksi deskripsi from kuantitas indikator
function generateRencanaAksiDeskripsi(indikatorKuantitas) {
    // Pattern: "Jumlah {object} yang {verb1}, {verb2}, ... dan {verbN}"
    const match = indikatorKuantitas.match(/^Jumlah\s+(.+?)\s+yang\s+(.+)$/i);
    if (!match) return indikatorKuantitas; // fallback: return as-is

    const objectNoun = match[1]; // e.g., "dokumen"
    const verbsStr = match[2]; // e.g., "dianalisis, dievaluasi, dibahas dan disusun"

    // Split verbs by ", " and " dan "
    const verbParts = verbsStr.split(/,\s*|\s+dan\s+/).map(v => v.trim()).filter(v => v);

    // Convert each passive verb to active
    const activeVerbs = verbParts.map(v => convertDiToMe(v));

    // Join with commas and "dan"
    const joinedVerbs = joinWithDan(activeVerbs);

    // Capitalize first letter
    const capitalized = joinedVerbs.charAt(0).toUpperCase() + joinedVerbs.slice(1);

    return `${capitalized} ${objectNoun}`;
}

// Function to generate RHK Bawahan description from RHK Atasan
function generateRhkBawahanDeskripsi(atasanDeskripsi) {
    let deskripsi = atasanDeskripsi.trim();

    // Convert to lowercase for processing
    let lowerDeskripsi = deskripsi.toLowerCase();

    // Check if it starts with "terlaksananya"
    if (lowerDeskripsi.startsWith('terlaksananya')) {
        // Remove "terlaksananya" and trim, keep original case
        let sisaDeskripsi = deskripsi.substring('terlaksananya'.length).trim();
        // Lowercase first character only
        if (sisaDeskripsi.length > 0) {
            sisaDeskripsi = sisaDeskripsi.charAt(0).toLowerCase() + sisaDeskripsi.substring(1);
        }
        return `Tersedianya bahan ${sisaDeskripsi}`;
    }

    // Check if it starts with "tersedianya"
    if (lowerDeskripsi.startsWith('tersedianya')) {
        // Remove "tersedianya" and trim, keep original case
        let sisaDeskripsi = deskripsi.substring('tersedianya'.length).trim();
        // Lowercase first character only
        if (sisaDeskripsi.length > 0) {
            sisaDeskripsi = sisaDeskripsi.charAt(0).toLowerCase() + sisaDeskripsi.substring(1);
        }
        return `Tersedianya bahan dukungan ${sisaDeskripsi}`;
    }

    // Default: lowercase first character only, keep rest as-is
    let result = deskripsi.charAt(0).toLowerCase() + deskripsi.substring(1);
    return `Tersedianya bahan dukungan ${result}`;
}

// Function to add RHK Bawahan
async function addRhkBawahan(rhkAtasan, skpId) {
    const authToken = getAuthToken();
    const xsrfToken = getCookie('XSRF-TOKEN');

    const payload = {
        mode: "add",
        rhk_atasan_jenis: rhkAtasan.jenis || "rhk",
        klasifikasi: "",
        rhk_atasan: rhkAtasan.id,
        jenis: "utama",
        deskripsi: generateRhkBawahanDeskripsi(rhkAtasan.deskripsi)
    };

    const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
    };

    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    try {
        const response = await fetch(`https://kinerja.bkn.go.id/api/skp/${skpId}/rhk`, {
            method: 'POST',
            headers: headers,
            credentials: 'include',
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
        }

        const result = await response.json();
        console.log("RHK Bawahan added successfully:", result);
        return result;
    } catch (error) {
        console.error("Failed to add RHK Bawahan:", error);
        throw error;
    }
}

// Helper to join array items with commas and "dan" before last item
function joinWithDan(items) {
    if (items.length === 0) return '';
    if (items.length === 1) return items[0];
    if (items.length === 2) return items.join(' dan ');

    // 3+ items: "item1, item2, item3 dan item4"
    const lastItem = items[items.length - 1];
    const otherItems = items.slice(0, -1);
    return otherItems.join(', ') + ' dan ' + lastItem;
}

// Function to extract verb phrase from RHK description
function extractVerbPhrase(rhkDeskripsi) {
    let deskripsi = rhkDeskripsi.toLowerCase().trim();

    // Remove common prefixes
    deskripsi = deskripsi.replace(/^tersedianya\s+bahan\s+(dukungan\s+)?/i, '');
    deskripsi = deskripsi.replace(/^terlaksananya\s+(dukungan\s+)?/i, '');
    deskripsi = deskripsi.replace(/^tersedianya\s+/i, '');
    deskripsi = deskripsi.replace(/^terlaksananya\s+/i, '');

    // Common verb transformations
    const verbMap = {
        'analisis': { passive: 'dianalisis', active: 'menganalisis' },
        'verifikasi': { passive: 'diverifikasi', active: 'memverifikasi' },
        'evaluasi': { passive: 'dievaluasi', active: 'mengevaluasi' },
        'penyiapan': { passive: 'disiapkan', active: 'menyiapkan' },
        'pembahasan': { passive: 'dibahas', active: 'membahas' },
        'perumusan': { passive: 'dirumuskan', active: 'merumuskan' },
        'penyusunan': { passive: 'disusun', active: 'menyusun' },
        'pelaksanaan': { passive: 'dilaksanakan', active: 'melaksanakan' },
        'pengkajian': { passive: 'dikaji', active: 'mengkaji' },
    };

    // Try to find and transform verbs
    let passiveVerbs = [];
    let activeVerbs = [];

    for (const [noun, verbs] of Object.entries(verbMap)) {
        if (deskripsi.includes(noun)) {
            passiveVerbs.push(verbs.passive);
            activeVerbs.push(verbs.active);
        }
    }

    // If we found verbs, join them properly with commas and "dan"
    if (passiveVerbs.length > 0) {
        return {
            passive: joinWithDan(passiveVerbs),
            active: joinWithDan(activeVerbs)
        };
    }

    // Default fallback
    return {
        passive: 'disiapkan',
        active: 'menyiapkan'
    };
}

// Function to generate indikator descriptions
function generateIndikatorDeskripsi(rhkDeskripsi, aspek) {
    const verbs = extractVerbPhrase(rhkDeskripsi);

    switch (aspek) {
        case 'kuantitas':
            return `Jumlah dokumen yang ${verbs.passive}`;
        case 'kualitas':
            return `Persentase dokumen yang ${verbs.passive}`;
        case 'waktu':
            return `Rata-rata waktu yang diperlukan untuk ${verbs.active}`;
        default:
            return `Jumlah dokumen yang ${verbs.passive}`;
    }
}

// Function to add indicators for a RHK
async function addIndikators(rhkBawahan, skpId) {
    const authToken = getAuthToken();
    const xsrfToken = getCookie('XSRF-TOKEN');

    const indikators = [
        {
            aspek: 'kuantitas',
            deskripsi: generateIndikatorDeskripsi(rhkBawahan.rhk, 'kuantitas'),
            target: '12 Dokumen'
        },
        {
            aspek: 'kualitas',
            deskripsi: generateIndikatorDeskripsi(rhkBawahan.rhk, 'kualitas'),
            target: '100 %'
        },
        {
            aspek: 'waktu',
            deskripsi: generateIndikatorDeskripsi(rhkBawahan.rhk, 'waktu'),
            target: '12 Bulan'
        }
    ];

    const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
    };

    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    const results = [];

    // Add each indikator sequentially
    for (const indikator of indikators) {
        const payload = {
            mode: "add",
            rhk_id: rhkBawahan.rhk_id,
            rhk_bagian: rhkBawahan.bagian || "individu",
            aspek: indikator.aspek,
            deskripsi: indikator.deskripsi,
            target: indikator.target
        };

        try {
            const response = await fetch(`https://kinerja.bkn.go.id/api/skp/${skpId}/rhk/${rhkBawahan.rhk_id}/ind`, {
                method: 'POST',
                headers: headers,
                credentials: 'include',
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
            }

            const result = await response.json();
            console.log(`Indikator ${indikator.aspek} added successfully:`, result);
            results.push(result);
        } catch (error) {
            console.error(`Failed to add indikator ${indikator.aspek}:`, error);
            throw error;
        }
    }

    return results;
}

function createFloatingButton() {
    // Check if button already exists
    if (document.getElementById('ekin-load-rhk-btn')) {
        console.log("Button already exists, skipping creation");
        return;
    }

    // Check which type of page we're on
    const isAtasan = isAtasanPage();
    const isBawahan = isBawahanSkpPage();
    const isEviden = isEvidenPage();
    const isFeedback = isFeedbackBawahanPage();
    const isRenaksi = isRencanaAksiPage();

    if (!isAtasan && !isBawahan && !isEviden && !isFeedback && !isRenaksi) {
        console.log("Not on a supported page, button not created");
        return;
    }

    const pageType = isAtasan ? 'atasan' : (isEviden ? 'eviden' : (isFeedback ? 'feedback' : (isRenaksi ? 'renaksi' : 'bawahan')));
    console.log(`Creating floating button for ${pageType} page...`);
    const btn = document.createElement('button');
    btn.id = 'ekin-load-rhk-btn';

    if (isAtasan) {
        // Atasan page - Load Penilaian button
        btn.innerText = 'Load Penilaian';
        btn.addEventListener('click', async () => {
            const ids = getAtasanSkpIds();
            if (ids) {
                console.log("Atasan SKP IDs:", ids);
                showModal("Loading penilaian data...");
                const data = await fetchAtasanData(ids.skpId, ids.bawahanId);
                if (data) {
                    console.log("Atasan data fetched:", data);
                    updateAtasanModalContent(data, ids.skpId, ids.bawahanId);
                } else {
                    updateModalContent({ error: "Failed to fetch penilaian data." });
                }
            } else {
                alert("SKP IDs not found in URL.");
            }
        });
    } else if (isEviden) {
        // Eviden page - Load Evidence button
        btn.innerText = 'Load Evidence';
        btn.addEventListener('click', async () => {
            const ids = getEvidenIds();
            if (ids) {
                console.log("Eviden IDs:", ids);
                showModal("Loading evidence data...");
                const data = await fetchEvidenData(ids.skpId, ids.penilaianId);
                if (data) {
                    console.log("Eviden data fetched:", data);
                    updateEvidenModalContent(data, ids.skpId, ids.penilaianId);
                } else {
                    updateModalContent({ error: "Failed to fetch evidence data." });
                }
            } else {
                alert("Eviden IDs not found in URL.");
            }
        });
    } else if (isFeedback) {
        // Feedback bawahan page - Load Feedback button
        btn.innerText = 'Load Feedback';
        btn.addEventListener('click', async () => {
            const ids = getFeedbackBawahanIds();
            if (ids) {
                console.log("Feedback IDs:", ids);
                showModal("Loading rekap bawahan...");
                const data = await fetchRekapBawahan(ids.skpId, ids.penilaianId);
                if (data) {
                    console.log("Rekap bawahan fetched:", data);
                    updateFeedbackModalContent(data, ids.skpId, ids.penilaianId);
                } else {
                    updateModalContent({ error: "Failed to fetch rekap bawahan." });
                }
            } else {
                alert("Feedback IDs not found in URL.");
            }
        });
    } else if (isRenaksi) {
        // Rencana Aksi page
        btn.innerText = 'Load Rencana Aksi';
        btn.addEventListener('click', async () => {
            const ids = getRencanaAksiIds();
            if (ids) {
                console.log("Rencana Aksi IDs:", ids);
                showModal("Loading rencana aksi data...");
                const data = await fetchRencanaAksi(ids.skpId, ids.penilaianId);
                if (data) {
                    console.log("Rencana aksi data fetched:", data);
                    updateRencanaAksiModalContent(data, ids.skpId, ids.penilaianId);
                } else {
                    updateModalContent({ error: "Failed to fetch rencana aksi data." });
                }
            } else {
                alert("Rencana Aksi IDs not found in URL.");
            }
        });
    } else {
        // Bawahan page - Load RHK Atasan button
        btn.innerText = 'Load RHK Atasan';
        btn.addEventListener('click', async () => {
            const skpId = getSkpIdFromUrl();
            if (skpId) {
                console.log("SKP ID:", skpId);
                showModal("Loading data...");
                const data = await fetchData(skpId);
                if (data) {
                    console.log("Data fetched:", data);
                    updateModalContent(data);
                } else {
                    updateModalContent({ error: "Failed to fetch data." });
                }
            } else {
                alert("SKP ID not found in URL.");
            }
        });
    }

    document.body.appendChild(btn);
    console.log("Floating button created successfully");
}

function createModal() {
    const overlay = document.createElement('div');
    overlay.id = 'ekin-modal-overlay';
    overlay.style.display = 'none'; // Hidden by default

    const modal = document.createElement('div');
    modal.id = 'ekin-modal';

    const closeBtn = document.createElement('span');
    closeBtn.id = 'ekin-modal-close';
    closeBtn.innerText = '×';
    closeBtn.addEventListener('click', () => {
        overlay.style.display = 'none';
    });

    const content = document.createElement('div');
    content.id = 'ekin-modal-content';

    modal.appendChild(closeBtn);
    modal.appendChild(content);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
}

function showModal(initialText) {
    const overlay = document.getElementById('ekin-modal-overlay');
    const content = document.getElementById('ekin-modal-content');
    if (overlay && content) {
        content.innerText = initialText || "";
        overlay.style.display = 'flex';
    }
}

// Update modal content for Atasan/Penilaian page
function updateAtasanModalContent(data, skpId, bawahanId) {
    const content = document.getElementById('ekin-modal-content');
    if (!content) return;

    content.innerHTML = ''; // Clear previous content

    if (!data || !data.data) {
        content.innerText = 'No data found or invalid format.';
        const pre = document.createElement('pre');
        pre.innerText = JSON.stringify(data, null, 2);
        content.appendChild(pre);
        return;
    }

    const apiData = data.data;
    const perilakuList = apiData.perilaku || [];
    const info = apiData.info || {};

    // Title with pegawai info
    const titleInfo = document.createElement('div');
    titleInfo.style.marginBottom = '15px';
    titleInfo.innerHTML = `
        <h3 style="margin: 0 0 5px 0;">Penilaian Perilaku</h3>
        <p style="margin: 0; font-size: 0.9em; color: #666;">
            <strong>${info.pegawai_nama || '-'}</strong> (${info.pegawai_nip || '-'})<br>
            ${info.pegawai_jabatan || '-'}
        </p>
    `;
    content.appendChild(titleInfo);

    // Isi Semua button
    const btnIsiSemua = document.createElement('button');
    btnIsiSemua.innerText = 'Isi Semua Ekspektasi';
    btnIsiSemua.className = 'ekin-btn-fill-all';
    btnIsiSemua.style.marginBottom = '15px';
    btnIsiSemua.addEventListener('click', async () => {
        btnIsiSemua.disabled = true;
        btnIsiSemua.innerText = 'Mengisi semua...';
        try {
            await updateAllPerilakuFeedbacks(skpId, bawahanId, perilakuList);
            alert('Semua ekspektasi perilaku berhasil diisi!');
            // Refresh data
            const newData = await fetchAtasanData(skpId, bawahanId);
            if (newData) {
                updateAtasanModalContent(newData, skpId, bawahanId);
            }
        } catch (error) {
            alert('Gagal mengisi ekspektasi: ' + error.message);
            btnIsiSemua.disabled = false;
            btnIsiSemua.innerText = 'Isi Semua Ekspektasi';
        }
    });
    content.appendChild(btnIsiSemua);

    if (perilakuList.length === 0) {
        const p = document.createElement('p');
        p.innerText = 'No perilaku data available.';
        content.appendChild(p);
    } else {
        const table = document.createElement('table');
        table.className = 'ekin-table';
        table.style.width = '100%';
        table.style.borderCollapse = 'collapse';
        table.style.marginBottom = '20px';

        // Header
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        ['No', 'Jenis Perilaku', 'Ekspektasi Saat Ini', 'Aksi'].forEach(text => {
            const th = document.createElement('th');
            th.innerText = text;
            th.style.border = '1px solid #ddd';
            th.style.padding = '8px';
            th.style.backgroundColor = '#f2f2f2';
            th.style.textAlign = 'left';
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);

        // Body
        const tbody = document.createElement('tbody');
        perilakuList.forEach((item, index) => {
            const row = document.createElement('tr');

            // No
            const tdNo = document.createElement('td');
            tdNo.innerText = item.ref_perilaku_id || (index + 1);
            tdNo.style.border = '1px solid #ddd';
            tdNo.style.padding = '8px';
            tdNo.style.textAlign = 'center';
            row.appendChild(tdNo);

            // Jenis
            const tdJenis = document.createElement('td');
            tdJenis.innerText = item.jenis || '-';
            tdJenis.style.border = '1px solid #ddd';
            tdJenis.style.padding = '8px';
            row.appendChild(tdJenis);

            // Ekspektasi
            const tdEkspektasi = document.createElement('td');
            tdEkspektasi.innerText = item.ekspektasi || '(belum diisi)';
            tdEkspektasi.style.border = '1px solid #ddd';
            tdEkspektasi.style.padding = '8px';
            tdEkspektasi.style.fontSize = '0.9em';
            tdEkspektasi.style.fontStyle = item.ekspektasi ? 'normal' : 'italic';
            tdEkspektasi.style.color = item.ekspektasi ? '#000' : '#999';
            row.appendChild(tdEkspektasi);

            // Aksi
            const tdAksi = document.createElement('td');
            tdAksi.style.border = '1px solid #ddd';
            tdAksi.style.padding = '8px';

            const btnIsi = document.createElement('button');
            btnIsi.innerText = 'Isi';
            btnIsi.className = 'ekin-btn-fill-single';
            btnIsi.addEventListener('click', async () => {
                btnIsi.disabled = true;
                btnIsi.innerText = 'Mengisi...';
                try {
                    await updatePerilakuFeedback(skpId, bawahanId, item);
                    alert(`Ekspektasi "${item.jenis}" berhasil diisi!`);
                    // Refresh data
                    const newData = await fetchAtasanData(skpId, bawahanId);
                    if (newData) {
                        updateAtasanModalContent(newData, skpId, bawahanId);
                    }
                } catch (error) {
                    alert('Gagal mengisi ekspektasi: ' + error.message);
                    btnIsi.disabled = false;
                    btnIsi.innerText = 'Isi';
                }
            });
            tdAksi.appendChild(btnIsi);
            row.appendChild(tdAksi);

            tbody.appendChild(row);
        });
        table.appendChild(tbody);
        content.appendChild(table);
    }

    // Add Raw Data view
    const debugDetails = document.createElement('details');
    debugDetails.style.marginTop = '20px';
    const summary = document.createElement('summary');
    summary.innerText = "View Raw JSON";
    summary.style.cursor = 'pointer';
    debugDetails.appendChild(summary);

    const pre = document.createElement('pre');
    pre.style.maxHeight = '200px';
    pre.style.overflow = 'auto';
    pre.style.backgroundColor = '#f8f9fa';
    pre.style.padding = '10px';
    pre.style.fontSize = '0.85em';
    pre.innerText = JSON.stringify(data, null, 2);
    debugDetails.appendChild(pre);

    content.appendChild(debugDetails);
}

// Update modal content for Feedback Bawahan page
async function updateFeedbackModalContent(rekapData, atasanSkpId, penilaianId) {
    const content = document.getElementById('ekin-modal-content');
    if (!content) return;

    content.innerHTML = ''; // Clear previous content

    // Handle different response structures
    let pegawaiList = null;

    if (Array.isArray(rekapData)) {
        // Direct array response
        pegawaiList = rekapData;
    } else if (rekapData && rekapData.data && Array.isArray(rekapData.data)) {
        // Wrapped in data property
        pegawaiList = rekapData.data;
    } else if (rekapData && Array.isArray(rekapData.pegawai)) {
        // Wrapped in pegawai property
        pegawaiList = rekapData.pegawai;
    }

    if (!pegawaiList || pegawaiList.length === 0) {
        content.innerText = 'No rekap data found or invalid format.';
        const pre = document.createElement('pre');
        pre.innerText = JSON.stringify(rekapData, null, 2);
        content.appendChild(pre);
        return;
    }

    // Filter pegawai yang belum dinilai (hasil_kerja, perilaku_kerja, hasil_akhir masih null)
    const belumDinilai = pegawaiList.filter(p => !p.hasil_kerja && !p.perilaku_kerja && !p.hasil_akhir);

    // Title
    const title = document.createElement('h3');
    title.innerText = 'Auto-Fill Feedback Bawahan';
    title.style.marginTop = '0';
    content.appendChild(title);

    const info = document.createElement('p');
    info.innerHTML = `Total pegawai: <strong>${pegawaiList.length}</strong> | Belum dinilai: <strong>${belumDinilai.length}</strong>`;
    info.style.marginBottom = '15px';
    content.appendChild(info);

    if (belumDinilai.length === 0) {
        const notice = document.createElement('p');
        notice.innerText = 'Semua pegawai sudah dinilai! 🎉';
        notice.style.color = '#28a745';
        notice.style.fontWeight = 'bold';
        content.appendChild(notice);
    } else {
        // Instructions
        const instructions = document.createElement('div');
        instructions.style.backgroundColor = '#f8f9fa';
        instructions.style.padding = '10px';
        instructions.style.borderRadius = '4px';
        instructions.style.marginBottom = '15px';
        instructions.innerHTML = `
            <strong>Cara kerja:</strong><br>
            1. Pilih pegawai yang ingin diberi feedback<br>
            2. Klik "Isi Feedback" untuk mengirim feedback kinerja (3 indikator) dan perilaku (7 item)<br>
            3. Feedback akan otomatis terisi sesuai template yang sudah didefinisikan
        `;
        content.appendChild(instructions);

        // Pegawai table
        const table = document.createElement('table');
        table.className = 'ekin-table';
        table.style.width = '100%';
        table.style.borderCollapse = 'collapse';
        table.style.marginBottom = '20px';

        // Header
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        ['No', 'NIP', 'Nama', 'Jabatan', 'Status', 'Aksi'].forEach(text => {
            const th = document.createElement('th');
            th.innerText = text;
            th.style.border = '1px solid #ddd';
            th.style.padding = '8px';
            th.style.backgroundColor = '#f2f2f2';
            th.style.textAlign = 'left';
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);

        // Body
        const tbody = document.createElement('tbody');
        belumDinilai.forEach((pegawai, index) => {
            const row = document.createElement('tr');

            // No
            const tdNo = document.createElement('td');
            tdNo.innerText = index + 1;
            tdNo.style.border = '1px solid #ddd';
            tdNo.style.padding = '8px';
            tdNo.style.textAlign = 'center';
            row.appendChild(tdNo);

            // NIP
            const tdNip = document.createElement('td');
            tdNip.innerText = pegawai.nip || '-';
            tdNip.style.border = '1px solid #ddd';
            tdNip.style.padding = '8px';
            tdNip.style.fontSize = '0.9em';
            row.appendChild(tdNip);

            // Nama
            const tdNama = document.createElement('td');
            tdNama.innerText = pegawai.nama || '-';
            tdNama.style.border = '1px solid #ddd';
            tdNama.style.padding = '8px';
            tdNama.style.fontWeight = 'bold';
            row.appendChild(tdNama);

            // Jabatan
            const tdJabatan = document.createElement('td');
            tdJabatan.innerText = pegawai.pegawai_jabatan || '-';
            tdJabatan.style.border = '1px solid #ddd';
            tdJabatan.style.padding = '8px';
            tdJabatan.style.fontSize = '0.85em';
            row.appendChild(tdJabatan);

            // Status
            const tdStatus = document.createElement('td');
            tdStatus.innerText = pegawai.status || '-';
            tdStatus.style.border = '1px solid #ddd';
            tdStatus.style.padding = '8px';
            tdStatus.style.textAlign = 'center';
            row.appendChild(tdStatus);

            // Aksi
            const tdAksi = document.createElement('td');
            tdAksi.style.border = '1px solid #ddd';
            tdAksi.style.padding = '8px';

            const btnFeedback = document.createElement('button');
            btnFeedback.innerText = 'Isi Feedback';
            btnFeedback.className = 'ekin-btn-fill-single';
            btnFeedback.addEventListener('click', async () => {
                btnFeedback.disabled = true;
                btnFeedback.innerText = 'Sedang mengisi...';

                try {
                    // Fetch eviden bawahan untuk mendapatkan indikator dan perilaku
                    console.log('Fetching eviden_bawahan:', { atasanSkpId, penilaianId, bawahanSkpId: pegawai.skp_id });
                    const evidenData = await fetchEvidenBawahan(atasanSkpId, penilaianId, pegawai.skp_id);

                    console.log('Eviden data received:', evidenData);

                    if (!evidenData) {
                        throw new Error('Gagal mengambil data eviden bawahan (response null)');
                    }

                    if (!evidenData.data) {
                        console.error('Eviden response structure:', evidenData);
                        throw new Error('Data eviden tidak memiliki struktur yang diharapkan');
                    }

                    const kinerjaList = evidenData.data.kinerja || [];
                    const perilakuList = evidenData.data.perilaku || [];

                    console.log(`Found ${kinerjaList.length} kinerja, ${perilakuList.length} perilaku`);

                    let successCount = 0;
                    let failCount = 0;

                    // Post feedback untuk setiap indikator kinerja
                    for (const kinerja of kinerjaList) {
                        if (kinerja.indikators) {
                            for (const indikator of kinerja.indikators) {
                                const feedback = FEEDBACK_KINERJA[indikator.aspek];
                                if (feedback) {
                                    try {
                                        await postFeedback(atasanSkpId, penilaianId, pegawai.skp_id, indikator.id, feedback, 'kinerja', kinerja.bagian);
                                        successCount++;
                                    } catch (error) {
                                        console.error(`Failed feedback kinerja for ${indikator.id}:`, error);
                                        failCount++;
                                    }
                                }
                            }
                        }
                    }

                    // Post feedback untuk setiap perilaku
                    for (const perilaku of perilakuList) {
                        const feedback = FEEDBACK_PERILAKU[perilaku.ref_perilaku_id];
                        if (feedback) {
                            try {
                                await postFeedback(atasanSkpId, penilaianId, pegawai.skp_id, perilaku.skp_perilaku_id, feedback, 'perilaku');
                                successCount++;
                            } catch (error) {
                                console.error(`Failed feedback perilaku for ${perilaku.skp_perilaku_id}:`, error);
                                failCount++;
                            }
                        }
                    }

                    alert(`Selesai untuk ${pegawai.nama}!\nBerhasil: ${successCount}\nGagal: ${failCount}`);

                    // Refresh data
                    const newData = await fetchRekapBawahan(atasanSkpId, penilaianId);
                    if (newData) {
                        updateFeedbackModalContent(newData, atasanSkpId, penilaianId);
                    }
                } catch (error) {
                    alert('Gagal mengisi feedback: ' + error.message);
                    btnFeedback.disabled = false;
                    btnFeedback.innerText = 'Isi Feedback';
                }
            });
            tdAksi.appendChild(btnFeedback);
            row.appendChild(tdAksi);

            tbody.appendChild(row);
        });
        table.appendChild(tbody);
        content.appendChild(table);
    }

    // Add Raw Data view
    const debugDetails = document.createElement('details');
    debugDetails.style.marginTop = '20px';
    const summary = document.createElement('summary');
    summary.innerText = "View Raw JSON";
    summary.style.cursor = 'pointer';
    debugDetails.appendChild(summary);

    const pre = document.createElement('pre');
    pre.style.maxHeight = '200px';
    pre.style.overflow = 'auto';
    pre.style.backgroundColor = '#f8f9fa';
    pre.style.padding = '10px';
    pre.style.fontSize = '0.85em';
    pre.innerText = JSON.stringify(rekapData, null, 2);
    debugDetails.appendChild(pre);

    content.appendChild(debugDetails);
}

// Update modal content for Rencana Aksi page
function updateRencanaAksiModalContent(responseData, skpId, penilaianId) {
    const content = document.getElementById('ekin-modal-content');
    if (!content) return;

    content.innerHTML = '';

    // Handle response structure
    let rencanaAksiList = null;
    if (responseData && responseData.data && Array.isArray(responseData.data.rencana_aksi)) {
        rencanaAksiList = responseData.data.rencana_aksi;
    } else if (responseData && Array.isArray(responseData.rencana_aksi)) {
        rencanaAksiList = responseData.rencana_aksi;
    } else if (Array.isArray(responseData)) {
        rencanaAksiList = responseData;
    }

    if (!rencanaAksiList || rencanaAksiList.length === 0) {
        content.innerText = 'No rencana aksi data found or invalid format.';
        const pre = document.createElement('pre');
        pre.innerText = JSON.stringify(responseData, null, 2);
        content.appendChild(pre);
        return;
    }

    // Title
    const title = document.createElement('h3');
    title.innerText = 'Auto-Fill Rencana Aksi';
    title.style.marginTop = '0';
    content.appendChild(title);

    const info = document.createElement('p');
    info.innerHTML = `Total RHK: <strong>${rencanaAksiList.length}</strong>`;
    info.style.marginBottom = '10px';
    content.appendChild(info);

    // Instructions
    const instructions = document.createElement('div');
    instructions.style.backgroundColor = '#f8f9fa';
    instructions.style.padding = '10px';
    instructions.style.borderRadius = '4px';
    instructions.style.marginBottom = '15px';
    instructions.innerHTML = `
        <strong>Cara kerja:</strong><br>
        1. Deskripsi diambil dari indikator kuantitas, diubah dari kalimat pasif ke aktif<br>
        2. Target diambil dari indikator kuantitas<br>
        3. Klik "Isi Semua" atau "Isi" per RHK
    `;
    content.appendChild(instructions);

    // Isi Semua button
    const btnFillAll = document.createElement('button');
    btnFillAll.innerText = 'Isi Semua Rencana Aksi';
    btnFillAll.className = 'ekin-btn-fill-all';
    btnFillAll.style.marginBottom = '15px';
    btnFillAll.addEventListener('click', async () => {
        btnFillAll.disabled = true;
        btnFillAll.innerText = 'Sedang mengisi semua...';

        let successCount = 0;
        let failCount = 0;

        for (const rhk of rencanaAksiList) {
            const kuantitasInd = rhk.indikators ? rhk.indikators.find(i => i.aspek === 'kuantitas') : null;
            if (!kuantitasInd) {
                console.log(`No kuantitas indikator for RHK ${rhk.rhk_id}, skipping`);
                failCount++;
                continue;
            }

            const deskripsi = generateRencanaAksiDeskripsi(kuantitasInd.indikator);
            const target = kuantitasInd.target;

            try {
                await postRencanaAksi(skpId, penilaianId, rhk.rhk_id, deskripsi, target, rhk.bagian);
                successCount++;
            } catch (error) {
                console.error(`Failed rencana aksi for RHK ${rhk.rhk_id}:`, error);
                failCount++;
            }
        }

        alert(`Selesai!\nBerhasil: ${successCount}\nGagal: ${failCount}`);

        // Refresh
        const newData = await fetchRencanaAksi(skpId, penilaianId);
        if (newData) {
            updateRencanaAksiModalContent(newData, skpId, penilaianId);
        }
    });
    content.appendChild(btnFillAll);

    // Table
    const table = document.createElement('table');
    table.className = 'ekin-table';
    table.style.width = '100%';
    table.style.borderCollapse = 'collapse';
    table.style.marginBottom = '20px';

    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    ['No', 'RHK', 'Deskripsi (Preview)', 'Target', 'Aksi'].forEach(text => {
        const th = document.createElement('th');
        th.innerText = text;
        th.style.border = '1px solid #ddd';
        th.style.padding = '8px';
        th.style.backgroundColor = '#f2f2f2';
        th.style.textAlign = 'left';
        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    rencanaAksiList.forEach((rhk, index) => {
        const kuantitasInd = rhk.indikators ? rhk.indikators.find(i => i.aspek === 'kuantitas') : null;
        const deskripsi = kuantitasInd ? generateRencanaAksiDeskripsi(kuantitasInd.indikator) : '-';
        const target = kuantitasInd ? kuantitasInd.target : '-';

        const row = document.createElement('tr');

        // No
        const tdNo = document.createElement('td');
        tdNo.innerText = index + 1;
        tdNo.style.border = '1px solid #ddd';
        tdNo.style.padding = '8px';
        tdNo.style.textAlign = 'center';
        row.appendChild(tdNo);

        // RHK
        const tdRhk = document.createElement('td');
        tdRhk.innerText = (rhk.rhk || '-').replace(/\n/g, ' ');
        tdRhk.style.border = '1px solid #ddd';
        tdRhk.style.padding = '8px';
        tdRhk.style.fontSize = '0.85em';
        tdRhk.style.maxWidth = '250px';
        row.appendChild(tdRhk);

        // Deskripsi Preview
        const tdDeskripsi = document.createElement('td');
        tdDeskripsi.innerText = deskripsi;
        tdDeskripsi.style.border = '1px solid #ddd';
        tdDeskripsi.style.padding = '8px';
        tdDeskripsi.style.fontWeight = 'bold';
        tdDeskripsi.style.color = '#2196F3';
        row.appendChild(tdDeskripsi);

        // Target
        const tdTarget = document.createElement('td');
        tdTarget.innerText = target;
        tdTarget.style.border = '1px solid #ddd';
        tdTarget.style.padding = '8px';
        tdTarget.style.textAlign = 'center';
        row.appendChild(tdTarget);

        // Aksi
        const tdAksi = document.createElement('td');
        tdAksi.style.border = '1px solid #ddd';
        tdAksi.style.padding = '8px';

        if (kuantitasInd) {
            const btnIsi = document.createElement('button');
            btnIsi.innerText = 'Isi';
            btnIsi.className = 'ekin-btn-fill-single';
            btnIsi.addEventListener('click', async () => {
                btnIsi.disabled = true;
                btnIsi.innerText = '...';
                try {
                    await postRencanaAksi(skpId, penilaianId, rhk.rhk_id, deskripsi, target, rhk.bagian);
                    alert(`Rencana aksi untuk RHK #${index + 1} berhasil!`);
                    const newData = await fetchRencanaAksi(skpId, penilaianId);
                    if (newData) updateRencanaAksiModalContent(newData, skpId, penilaianId);
                } catch (error) {
                    alert('Gagal: ' + error.message);
                    btnIsi.disabled = false;
                    btnIsi.innerText = 'Isi';
                }
            });
            tdAksi.appendChild(btnIsi);
        } else {
            tdAksi.innerText = 'No kuantitas';
            tdAksi.style.color = '#999';
        }
        row.appendChild(tdAksi);

        tbody.appendChild(row);
    });
    table.appendChild(tbody);
    content.appendChild(table);

    // Raw JSON
    const debugDetails = document.createElement('details');
    debugDetails.style.marginTop = '20px';
    const summary = document.createElement('summary');
    summary.innerText = "View Raw JSON";
    summary.style.cursor = 'pointer';
    debugDetails.appendChild(summary);
    const pre = document.createElement('pre');
    pre.style.maxHeight = '200px';
    pre.style.overflow = 'auto';
    pre.style.backgroundColor = '#f8f9fa';
    pre.style.padding = '10px';
    pre.style.fontSize = '0.85em';
    pre.innerText = JSON.stringify(responseData, null, 2);
    debugDetails.appendChild(pre);
    content.appendChild(debugDetails);
}

// Update modal content for Eviden page
function updateEvidenModalContent(data, skpId, penilaianId) {
    const content = document.getElementById('ekin-modal-content');
    if (!content) return;

    content.innerHTML = ''; // Clear previous content

    if (!data || !data.data) {
        content.innerText = 'No data found or invalid format.';
        const pre = document.createElement('pre');
        pre.innerText = JSON.stringify(data, null, 2);
        content.appendChild(pre);
        return;
    }

    const apiData = data.data;
    const kinerjaList = apiData.kinerja || [];

    // Flatten indikators from all kinerja
    const allIndikators = [];
    kinerjaList.forEach(kinerja => {
        if (kinerja.indikators) {
            kinerja.indikators.forEach(indikator => {
                allIndikators.push({
                    ...indikator,
                    bagian: kinerja.bagian,
                    rhk: kinerja.rhk
                });
            });
        }
    });

    // Title
    const title = document.createElement('h3');
    title.innerText = 'Auto-Fill Evidence & Realisasi';
    title.style.marginTop = '0';
    content.appendChild(title);

    // Drive Link Input
    const inputGroup = document.createElement('div');
    inputGroup.style.marginBottom = '15px';

    const label = document.createElement('label');
    label.innerText = 'Link Bukti Dukung (Google Drive):';
    label.style.display = 'block';
    label.style.marginBottom = '5px';
    label.style.fontWeight = 'bold';
    inputGroup.appendChild(label);

    const driveInput = document.createElement('input');
    driveInput.type = 'text';
    driveInput.id = 'ekin-drive-link';
    driveInput.placeholder = 'https://drive.google.com/drive/folders/...';
    driveInput.style.width = '100%';
    driveInput.style.padding = '8px';
    driveInput.style.border = '1px solid #ddd';
    driveInput.style.borderRadius = '4px';
    driveInput.style.boxSizing = 'border-box';
    inputGroup.appendChild(driveInput);

    content.appendChild(inputGroup);

    // Isi Semua Button
    const btnIsiSemua = document.createElement('button');
    btnIsiSemua.innerText = 'Isi Semua Evidence & Realisasi';
    btnIsiSemua.className = 'ekin-btn-fill-all';
    btnIsiSemua.style.marginBottom = '15px';
    btnIsiSemua.addEventListener('click', async () => {
        const driveLink = driveInput.value.trim();
        if (!driveLink) {
            alert('Harap isi link Google Drive terlebih dahulu!');
            driveInput.focus();
            return;
        }

        btnIsiSemua.disabled = true;
        btnIsiSemua.innerText = 'Sedang mengisi...';

        let successCount = 0;
        let failCount = 0;

        for (const indikator of allIndikators) {
            try {
                // POST bukti dukung
                await postBuktiDukung(skpId, penilaianId, indikator, driveLink);
                // PUT realisasi
                await putRealisasi(skpId, penilaianId, indikator);
                successCount++;
            } catch (error) {
                console.error(`Failed for indikator ${indikator.id}:`, error);
                failCount++;
            }
        }

        alert(`Selesai!\nBerhasil: ${successCount}\nGagal: ${failCount}`);

        // Refresh data
        const newData = await fetchEvidenData(skpId, penilaianId);
        if (newData) {
            updateEvidenModalContent(newData, skpId, penilaianId);
        } else {
            btnIsiSemua.disabled = false;
            btnIsiSemua.innerText = 'Isi Semua Evidence & Realisasi';
        }
    });
    content.appendChild(btnIsiSemua);

    if (allIndikators.length === 0) {
        const p = document.createElement('p');
        p.innerText = 'No indikator data available.';
        content.appendChild(p);
    } else {
        const table = document.createElement('table');
        table.className = 'ekin-table';
        table.style.width = '100%';
        table.style.borderCollapse = 'collapse';
        table.style.marginBottom = '20px';

        // Header
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        ['No', 'RHK', 'Aspek', 'Indikator', 'Target', 'Realisasi', 'Aksi'].forEach(text => {
            const th = document.createElement('th');
            th.innerText = text;
            th.style.border = '1px solid #ddd';
            th.style.padding = '8px';
            th.style.backgroundColor = '#f2f2f2';
            th.style.textAlign = 'left';
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);

        // Body
        const tbody = document.createElement('tbody');
        allIndikators.forEach((item, index) => {
            const row = document.createElement('tr');

            // No
            const tdNo = document.createElement('td');
            tdNo.innerText = index + 1;
            tdNo.style.border = '1px solid #ddd';
            tdNo.style.padding = '8px';
            tdNo.style.textAlign = 'center';
            row.appendChild(tdNo);

            // RHK
            const tdRhk = document.createElement('td');
            tdRhk.innerText = item.rhk || '-';
            tdRhk.style.border = '1px solid #ddd';
            tdRhk.style.padding = '8px';
            tdRhk.style.fontSize = '0.85em';
            row.appendChild(tdRhk);

            // Aspek
            const tdAspek = document.createElement('td');
            tdAspek.innerText = item.aspek || '-';
            tdAspek.style.border = '1px solid #ddd';
            tdAspek.style.padding = '8px';
            tdAspek.style.textAlign = 'center';
            row.appendChild(tdAspek);

            // Indikator
            const tdIndikator = document.createElement('td');
            tdIndikator.innerText = item.indikator || '-';
            tdIndikator.style.border = '1px solid #ddd';
            tdIndikator.style.padding = '8px';
            tdIndikator.style.fontSize = '0.9em';
            row.appendChild(tdIndikator);

            // Target
            const tdTarget = document.createElement('td');
            tdTarget.innerText = item.target || '-';
            tdTarget.style.border = '1px solid #ddd';
            tdTarget.style.padding = '8px';
            tdTarget.style.textAlign = 'center';
            row.appendChild(tdTarget);

            // Realisasi
            const tdRealisasi = document.createElement('td');
            const realisasiValue = item.realisasi?.realisasi || '(belum diisi)';
            tdRealisasi.innerText = realisasiValue;
            tdRealisasi.style.border = '1px solid #ddd';
            tdRealisasi.style.padding = '8px';
            tdRealisasi.style.textAlign = 'center';
            tdRealisasi.style.fontStyle = item.realisasi?.realisasi ? 'normal' : 'italic';
            tdRealisasi.style.color = item.realisasi?.realisasi ? '#000' : '#999';
            row.appendChild(tdRealisasi);

            // Aksi
            const tdAksi = document.createElement('td');
            tdAksi.style.border = '1px solid #ddd';
            tdAksi.style.padding = '8px';

            const btnIsi = document.createElement('button');
            btnIsi.innerText = 'Isi';
            btnIsi.className = 'ekin-btn-fill-single';
            btnIsi.addEventListener('click', async () => {
                const driveLink = driveInput.value.trim();
                if (!driveLink) {
                    alert('Harap isi link Google Drive terlebih dahulu!');
                    driveInput.focus();
                    return;
                }

                btnIsi.disabled = true;
                btnIsi.innerText = 'Mengisi...';
                try {
                    await postBuktiDukung(skpId, penilaianId, item, driveLink);
                    await putRealisasi(skpId, penilaianId, item);
                    alert('Evidence dan realisasi berhasil diisi!');
                    // Refresh data  
                    const newData = await fetchEvidenData(skpId, penilaianId);
                    if (newData) {
                        updateEvidenModalContent(newData, skpId, penilaianId);
                    }
                } catch (error) {
                    alert('Gagal mengisi: ' + error.message);
                    btnIsi.disabled = false;
                    btnIsi.innerText = 'Isi';
                }
            });
            tdAksi.appendChild(btnIsi);
            row.appendChild(tdAksi);

            tbody.appendChild(row);
        });
        table.appendChild(tbody);
        content.appendChild(table);
    }

    // Add Raw Data view
    const debugDetails = document.createElement('details');
    debugDetails.style.marginTop = '20px';
    const summary = document.createElement('summary');
    summary.innerText = "View Raw JSON";
    summary.style.cursor = 'pointer';
    debugDetails.appendChild(summary);

    const pre = document.createElement('pre');
    pre.style.maxHeight = '200px';
    pre.style.overflow = 'auto';
    pre.style.backgroundColor = '#f8f9fa';
    pre.style.padding = '10px';
    pre.style.fontSize = '0.85em';
    pre.innerText = JSON.stringify(data, null, 2);
    debugDetails.appendChild(pre);

    content.appendChild(debugDetails);
}

function updateModalContent(data) {
    const content = document.getElementById('ekin-modal-content');
    if (!content) return;

    content.innerHTML = ''; // Clear previous content

    if (!data || !data.data) {
        content.innerText = 'No data found or invalid format.';
        const pre = document.createElement('pre');
        pre.innerText = JSON.stringify(data, null, 2);
        content.appendChild(pre);
        return;
    }

    const apiData = data.data;
    const rhkAtasanList = apiData.rhk_atasan || [];
    const rhkBawahanList = apiData.kinerja || [];
    const skpId = getSkpIdFromUrl();

    // Section 1: RHK Atasan
    const titleAtasan = document.createElement('h3');
    titleAtasan.innerText = 'RHK Atasan';
    titleAtasan.style.marginTop = '0';
    content.appendChild(titleAtasan);

    if (rhkAtasanList.length === 0) {
        const p = document.createElement('p');
        p.innerText = 'No RHK Atasan available.';
        content.appendChild(p);
    } else {
        const tableAtasan = document.createElement('table');
        tableAtasan.className = 'ekin-table';
        tableAtasan.style.width = '100%';
        tableAtasan.style.borderCollapse = 'collapse';
        tableAtasan.style.marginBottom = '20px';

        // Header
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        ['No', 'Jenis', 'Deskripsi', 'Aksi'].forEach(text => {
            const th = document.createElement('th');
            th.innerText = text;
            th.style.border = '1px solid #ddd';
            th.style.padding = '8px';
            th.style.backgroundColor = '#f2f2f2';
            th.style.textAlign = 'left';
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        tableAtasan.appendChild(thead);

        // Body
        const tbody = document.createElement('tbody');
        rhkAtasanList.forEach((item, index) => {
            const row = document.createElement('tr');

            // No
            const tdNo = document.createElement('td');
            tdNo.innerText = index + 1;
            tdNo.style.border = '1px solid #ddd';
            tdNo.style.padding = '8px';
            row.appendChild(tdNo);

            // Jenis
            const tdJenis = document.createElement('td');
            tdJenis.innerText = item.jenis_rhk || '-';
            tdJenis.style.border = '1px solid #ddd';
            tdJenis.style.padding = '8px';
            row.appendChild(tdJenis);

            // Deskripsi
            const tdDeskripsi = document.createElement('td');
            tdDeskripsi.innerText = item.deskripsi || '-';
            tdDeskripsi.style.border = '1px solid #ddd';
            tdDeskripsi.style.padding = '8px';
            row.appendChild(tdDeskripsi);

            // Aksi
            const tdAksi = document.createElement('td');
            tdAksi.style.border = '1px solid #ddd';
            tdAksi.style.padding = '8px';

            const btnAdd = document.createElement('button');
            btnAdd.innerText = 'Tambah RHK Bawahan';
            btnAdd.className = 'ekin-btn-add-rhk';
            btnAdd.addEventListener('click', async () => {
                btnAdd.disabled = true;
                btnAdd.innerText = 'Menambahkan...';
                try {
                    await addRhkBawahan(item, skpId);
                    alert('RHK Bawahan berhasil ditambahkan!');
                    // Refresh data
                    const newData = await fetchData(skpId);
                    if (newData) {
                        updateModalContent(newData);
                    }
                } catch (error) {
                    alert('Gagal menambahkan RHK Bawahan: ' + error.message);
                    btnAdd.disabled = false;
                    btnAdd.innerText = 'Tambah RHK Bawahan';
                }
            });
            tdAksi.appendChild(btnAdd);
            row.appendChild(tdAksi);

            tbody.appendChild(row);
        });
        tableAtasan.appendChild(tbody);
        content.appendChild(tableAtasan);
    }

    // Section 2: RHK Bawahan (Kinerja)
    const titleBawahan = document.createElement('h3');
    titleBawahan.innerText = 'RHK Bawahan (Kinerja)';
    content.appendChild(titleBawahan);

    if (rhkBawahanList.length === 0) {
        const p = document.createElement('p');
        p.innerText = 'No RHK Bawahan available.';
        content.appendChild(p);
    } else {
        const tableBawahan = document.createElement('table');
        tableBawahan.className = 'ekin-table';
        tableBawahan.style.width = '100%';
        tableBawahan.style.borderCollapse = 'collapse';
        tableBawahan.style.marginBottom = '20px';

        // Header
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        ['No', 'Jenis', 'Deskripsi', 'RHK Atasan', 'Aksi'].forEach(text => {
            const th = document.createElement('th');
            th.innerText = text;
            th.style.border = '1px solid #ddd';
            th.style.padding = '8px';
            th.style.backgroundColor = '#e3f2fd';
            th.style.textAlign = 'left';
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        tableBawahan.appendChild(thead);

        // Body
        const tbody = document.createElement('tbody');
        rhkBawahanList.forEach((item, index) => {
            const row = document.createElement('tr');

            // No
            const tdNo = document.createElement('td');
            tdNo.innerText = index + 1;
            tdNo.style.border = '1px solid #ddd';
            tdNo.style.padding = '8px';
            row.appendChild(tdNo);

            // Jenis
            const tdJenis = document.createElement('td');
            tdJenis.innerText = item.jenis || '-';
            tdJenis.style.border = '1px solid #ddd';
            tdJenis.style.padding = '8px';
            row.appendChild(tdJenis);

            // Deskripsi
            const tdDeskripsi = document.createElement('td');
            tdDeskripsi.innerText = item.rhk || '-';
            tdDeskripsi.style.border = '1px solid #ddd';
            tdDeskripsi.style.padding = '8px';
            row.appendChild(tdDeskripsi);

            // RHK Atasan
            const tdAtasan = document.createElement('td');
            tdAtasan.innerText = item.rhk_atasan || '-';
            tdAtasan.style.border = '1px solid #ddd';
            tdAtasan.style.padding = '8px';
            tdAtasan.style.fontSize = '0.9em';
            row.appendChild(tdAtasan);

            // Aksi
            const tdAksi = document.createElement('td');
            tdAksi.style.border = '1px solid #ddd';
            tdAksi.style.padding = '8px';

            const btnAddIndikator = document.createElement('button');
            btnAddIndikator.innerText = 'Tambah Indikator';
            btnAddIndikator.className = 'ekin-btn-add-indikator';
            btnAddIndikator.addEventListener('click', async () => {
                btnAddIndikator.disabled = true;
                btnAddIndikator.innerText = 'Menambahkan...';
                try {
                    await addIndikators(item, skpId);
                    alert('3 Indikator berhasil ditambahkan!\n(Kuantitas, Kualitas, Waktu)');
                    // Refresh data
                    const newData = await fetchData(skpId);
                    if (newData) {
                        updateModalContent(newData);
                    }
                } catch (error) {
                    alert('Gagal menambahkan indikator: ' + error.message);
                    btnAddIndikator.disabled = false;
                    btnAddIndikator.innerText = 'Tambah Indikator';
                }
            });
            tdAksi.appendChild(btnAddIndikator);
            row.appendChild(tdAksi);

            tbody.appendChild(row);
        });
        tableBawahan.appendChild(tbody);
        content.appendChild(tableBawahan);
    }

    // Add Raw Data view (collapsible or at bottom) for debugging
    const debugDetails = document.createElement('details');
    debugDetails.style.marginTop = '20px';
    const summary = document.createElement('summary');
    summary.innerText = "View Raw JSON";
    summary.style.cursor = 'pointer';
    debugDetails.appendChild(summary);

    const pre = document.createElement('pre');
    pre.style.maxHeight = '200px';
    pre.style.overflow = 'auto';
    pre.style.backgroundColor = '#f8f9fa';
    pre.style.padding = '10px';
    pre.style.fontSize = '0.85em';
    pre.innerText = JSON.stringify(data, null, 2);
    debugDetails.appendChild(pre);

    content.appendChild(debugDetails);
}

// Initialize
function init() {
    console.log("Initializing extension...");
    createModal();
    createFloatingButton();
}

// Run on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Watch for URL changes (for SPA navigation)
let lastUrl = location.href;
new MutationObserver(() => {
    const currentUrl = location.href;
    if (currentUrl !== lastUrl) {
        console.log("URL changed from", lastUrl, "to", currentUrl);
        lastUrl = currentUrl;
        // Re-check if button should be shown
        createFloatingButton();
    }
}).observe(document, { subtree: true, childList: true });
