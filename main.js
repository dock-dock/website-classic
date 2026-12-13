// ==========================================================================
// NEXIA CLASSIC - JAVASCRIPT
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
    
    // 1. DYNAMIC SERVER TIME CLOCK
    const serverTimeEl = document.getElementById('server-time');
    
    function updateServerTime() {
        const now = new Date();
        // Shift time by +7 UTC (GMT+7 is standard for Classic Indonesian/Korean Server)
        const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
        const serverOffset = 7; 
        const serverDate = new Date(utc + (3600000 * serverOffset));
        
        let hrs = serverDate.getHours();
        let mins = serverDate.getMinutes();
        let secs = serverDate.getSeconds();
        
        // Pad single digits with leading zero
        hrs = hrs < 10 ? '0' + hrs : hrs;
        mins = mins < 10 ? '0' + mins : mins;
        secs = secs < 10 ? '0' + secs : secs;
        
        if (serverTimeEl) {
            serverTimeEl.textContent = `${hrs}:${mins}:${secs}`;
        }
    }
    
    setInterval(updateServerTime, 1000);
    updateServerTime();

    // 2. DYNAMIC PLAYER ONLINE & RANKINGS (Data Asli dari VPS)
    const playerCountEl = document.getElementById('player-count');

    const rankingTableBody = document.getElementById('ranking-table-body');

    // Helper untuk mewarnai icon berdasarkan index color
    function getIconFilter(iconColor) {
        if (!iconColor || iconColor <= 0) return '';
        const colorFilters = {
            1: 'sepia(1) saturate(5) hue-rotate(320deg) brightness(0.8)',
            2: 'sepia(1) saturate(5) hue-rotate(190deg) brightness(0.9)', // Metallic Blue
            3: 'brightness(1.8) contrast(0.8) saturate(0)',               // White
            4: 'brightness(0.3) contrast(1.5) saturate(0)',
            5: 'sepia(1) saturate(5) hue-rotate(10deg) brightness(1.1)',
            6: 'sepia(1) saturate(4) hue-rotate(70deg)',
            7: 'sepia(1) saturate(5) hue-rotate(90deg)',
            8: 'sepia(1) saturate(4) hue-rotate(15deg)',
            9: 'sepia(1) saturate(3) hue-rotate(160deg) brightness(1.2)',
            10: 'sepia(1) saturate(2.5) hue-rotate(340deg) brightness(0.6)',
            11: 'sepia(1) saturate(6) hue-rotate(310deg) brightness(0.5)',
            12: 'sepia(1) saturate(3.5) hue-rotate(350deg) brightness(0.8)',
            13: 'sepia(1) saturate(2.5) hue-rotate(170deg) brightness(1.1)',
            14: 'sepia(1) saturate(4) hue-rotate(190deg) brightness(0.5)',
            15: 'sepia(1) saturate(4) hue-rotate(240deg) brightness(0.5)',
            16: 'sepia(1) saturate(2) hue-rotate(160deg) brightness(1.4)',
            17: 'sepia(1) saturate(6) hue-rotate(340deg) brightness(1.0)',
            18: 'sepia(1) saturate(6) hue-rotate(350deg) brightness(1.0)',
            19: 'sepia(1) saturate(4) hue-rotate(350deg) brightness(1.2)',
            20: 'sepia(1) saturate(5) hue-rotate(310deg) brightness(0.9)',
            21: 'sepia(1) saturate(3) hue-rotate(230deg) brightness(1.1)',
            22: 'sepia(1) saturate(4) hue-rotate(250deg) brightness(0.9)',
            23: 'saturate(0) brightness(1.2)',
            24: 'saturate(0) brightness(0.4)',
            25: 'sepia(1) saturate(4) hue-rotate(310deg) brightness(0.5)',
            26: 'sepia(1) saturate(5) hue-rotate(340deg) brightness(1.1)',
            27: 'sepia(1) saturate(4) hue-rotate(120deg) brightness(1.2)',
            28: 'sepia(1) saturate(3.5) hue-rotate(80deg) brightness(0.5)',
            29: 'sepia(1) saturate(3) hue-rotate(330deg) brightness(0.4)',
            30: 'sepia(0.6) saturate(2) hue-rotate(350deg) brightness(1.1)',
            31: 'brightness(1.8) contrast(0.8) saturate(0)',
            32: 'sepia(1) saturate(5) hue-rotate(20deg) brightness(1.2)',
        };
        const filterVal = colorFilters[iconColor] || `sepia(1) saturate(4) hue-rotate(${(iconColor * 30) % 360}deg)`;
        return `filter: ${filterVal};`;
    }

    // Same priority as map-server, without changing the supplied snapshot.
    function sortPowerRanks(items) {
        return items.slice().sort((a, b) =>
            (Number(b.mark) || 0) - (Number(a.mark) || 0) ||
            (Number(b.power) || 0) - (Number(a.power) || 0) ||
            String(a.name).localeCompare(String(b.name))
        ).slice(0, 10);
    }

    // Helper untuk memformat path / baseclass / mark player di Hall of Power
    function getPlayerClassDescription(item) {
        if (!item) return '';
        const baseClasses = {
            1: 'Warrior',
            2: 'Rogue',
            3: 'Mage',
            4: 'Poet'
        };
        
        let baseClassId = item.pth_type || 0;
        let pathName = item.path_name || '';
        let mark = item.mark || 0;
        let rankName = item.rank_name || '';
        
        if (baseClassId === 0 && pathName) {
            const lowerPath = pathName.toLowerCase();
            if (lowerPath === 'warrior') baseClassId = 1;
            else if (lowerPath === 'rogue') baseClassId = 2;
            else if (lowerPath === 'mage') baseClassId = 3;
            else if (lowerPath === 'poet') baseClassId = 4;
        }
        
        const baseName = baseClasses[baseClassId] || '';
        const isBaseClass = !pathName || !baseName || pathName.toLowerCase() === baseName.toLowerCase() || ['warrior', 'rogue', 'mage', 'poet'].includes(pathName.toLowerCase());
        
        let markTitle = rankName;
        if (!markTitle && mark > 0 && baseClassId > 0) {
            const markTitles = {
                1: { 1: 'JunSa', 2: 'MuSa', 3: 'Gladiator' },
                2: { 1: 'Assassin', 2: 'NinJa', 3: 'TaeJa' },
                3: { 1: 'SulSa', 2: 'JuSulSa', 3: 'JuSin' },
                4: { 1: 'DoRin', 2: 'MyungRin', 3: 'ShinRin' }
            };
            markTitle = (markTitles[baseClassId] && markTitles[baseClassId][mark]) || `Mark ${mark}`;
        }
        
        const rankLabel = markTitle ? ` (${markTitle})` : '';
        const markLabel = mark > 0 ? ` | Mark ${mark}${rankLabel}` : '';
        
        if (isBaseClass) {
            if (baseName) {
                return `Takdir: ${baseName}${markLabel}`;
            }
            return '';
        } else {
            return `Takdir: ${baseName} | Subpath: ${pathName}${markLabel}`;
        }
    }

    const fortuneTableBody = document.getElementById('fortune-table-body');
    let cachedStatusData = null;
    let itemsDb = (typeof defaultItemsDb !== 'undefined') ? Object.assign({}, defaultItemsDb) : {};
    let mobsDb = (typeof defaultMobsDb !== 'undefined') ? Object.assign({}, defaultMobsDb) : {};
    let creationsData = [];

    // Metadata item dan monster sudah ditanam di wiki_data.js; tidak memerlukan SQL/API.

    // Ambil resep kreasi dari VPS secara asinkron
    fetch('creations.json')
        .then(response => {
            if (response.ok) return response.json();
            throw new Error('Gagal memuat creations.json');
        })
        .then(data => {
            creationsData = data;
            console.log('Resep kreasi berhasil dimuat dari database.');
        })
        .catch(err => {
            console.log('Kreasi kosong atau gagal dimuat:', err);
        });
    
    function updateServerStatus() {
        fetch('status.json', { cache: 'no-store' })
            .then(response => {
                if (!response.ok) throw new Error('Network response was not ok');
                return response.json();
            })
            .then(data => {
                cachedStatusData = data;
                if (playerCountEl && data.online !== undefined) {
                    playerCountEl.textContent = data.online;
                }

                // Update Yuri Game Season
                const gameSeasonEl = document.getElementById('game-season');
                if (gameSeasonEl && data.server_time) {
                    const seasons = {
                        1: 'Musim Semi',
                        2: 'Musim Panas',
                        3: 'Musim Gugur',
                        4: 'Musim Dingin'
                    };
                    const seasonName = seasons[data.server_time.season] || 'Musim Gugur';
                    const yuriYear = data.server_time.year || 1;
                    const gameDay = data.server_time.day || 1;
                    
                    // Format: Yuri 14, Musim Semi : H-89
                    gameSeasonEl.innerHTML = `<span style="font-weight:700; color:var(--color-gold-light);">Yuri ${yuriYear}, ${seasonName} : H-${gameDay}</span>`;
                }
                
                // Update tabel peringkat (Hall of Power)
                if (rankingTableBody && data.rankings && Array.isArray(data.rankings)) {
                    if (data.rankings.length === 0) {
                        rankingTableBody.innerHTML = `<tr><td colspan="3" style="text-align: center; padding: 10px 0; color: #666; font-style: italic;">Belum ada data peringkat.</td></tr>`;
                    } else {
                        let html = '';
                        sortPowerRanks(data.rankings).forEach((item, index) => {
                            const rankNum = index + 1;
                            let rankBadge = '';
                            if (rankNum === 1) rankBadge = '🥇';
                            else if (rankNum === 2) rankBadge = '🥈';
                            else if (rankNum === 3) rankBadge = '🥉';
                            else {
                                rankBadge = `<span style="display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; background: linear-gradient(to bottom, #4a301a, #2b1a0e); color: var(--color-gold-light); border-radius: 50%; border: 1px solid var(--color-gold-dark); font-size: 10px; font-weight: 800; box-shadow: 0 1px 3px rgba(0,0,0,0.5); text-shadow: 1px 1px 0px #000;">${rankNum}</span>`;
                            }
                            
                            // Format angka Power agar ringkas (misal: 1.250.000 menjadi 1.3M atau 1.3jt)
                            const rawPower = Number(item.power);
                            let formattedPower = rawPower.toString();
                            if (rawPower >= 1000000) {
                                formattedPower = (rawPower / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
                            } else if (rawPower >= 1000) {
                                formattedPower = (rawPower / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
                            }
                            
                            html += `
                                <tr style="border-bottom: 1px solid rgba(140, 107, 47, 0.15);">
                                    <td style="text-align: center; padding: 8px 4px; font-weight: 800; font-size: 13px;">${rankBadge}</td>
                                    <td style="text-align: left; padding: 7px 4px; color: #1a0b01; font-weight: bold;"><span class="power-player-name">${item.name}</span></td>
                                    <td style="text-align: center; padding: 8px 4px; color: #8c1a1a; font-weight: bold;">${formattedPower}</td>
                                </tr>
                            `;
                        });
                        rankingTableBody.innerHTML = html;
                    }
                }

                // Update tabel peringkat (Hall of Fortune)
                if (fortuneTableBody && data.fortune && Array.isArray(data.fortune)) {
                    if (data.fortune.length === 0) {
                        fortuneTableBody.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 10px 0; color: #666; font-style: italic;">Belum ada data peringkat.</td></tr>`;
                    } else {
                        let html = '';
                        data.fortune.slice(0, 10).forEach((item, index) => {
                            const rankNum = index + 1;
                            let rankBadge = '';
                            if (rankNum === 1) rankBadge = '🥇';
                            else if (rankNum === 2) rankBadge = '🥈';
                            else if (rankNum === 3) rankBadge = '🥉';
                            else {
                                rankBadge = `<span style="display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; background: linear-gradient(to bottom, #4a301a, #2b1a0e); color: var(--color-gold-light); border-radius: 50%; border: 1px solid var(--color-gold-dark); font-size: 10px; font-weight: 800; box-shadow: 0 1px 3px rgba(0,0,0,0.5); text-shadow: 1px 1px 0px #000;">${rankNum}</span>`;
                            }
                            
                            const rawGold = Number(item.gold);
                            let formattedGold = rawGold.toString();
                            if (rawGold >= 1000000) {
                                formattedGold = (rawGold / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
                            } else if (rawGold >= 1000) {
                                formattedGold = (rawGold / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
                            }
                            
                            html += `
                                <tr style="border-bottom: 1px solid rgba(140, 107, 47, 0.15);">
                                    <td style="text-align: center; padding: 8px 4px; font-weight: 800; font-size: 13px;">${rankBadge}</td>
                                    <td style="text-align: center; padding: 8px 4px; color: #1a0b01; font-weight: bold; text-transform: capitalize;">${item.name}</td>
                                    <td style="text-align: center; padding: 8px 4px;">${item.level}</td>
                                    <td style="text-align: center; padding: 8px 4px; color: #b58900; font-weight: bold;">${formattedGold}</td>
                                </tr>
                            `;
                        });
                        fortuneTableBody.innerHTML = html;
                    }
                }
            })
            .catch(err => {
                console.log('Gagal mengambil status server:', err);
                if (playerCountEl && playerCountEl.textContent === '0') {
                    playerCountEl.textContent = 'OFFLINE';
                }
            });
    }
    
    // Perbarui status setiap 30 detik
    setInterval(updateServerStatus, 30000);
    updateServerStatus();

    // 3. DATABASE SEARCH FILTERING LOGIC
    const searchInput = document.getElementById('db-search');
    const databaseListItems = document.querySelectorAll('.database-list li');
    
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase().trim();
            
            databaseListItems.forEach(item => {
                const text = item.textContent.toLowerCase();
                const key = item.getAttribute('data-search').toLowerCase();
                
                if (text.includes(query) || key.includes(query)) {
                    item.style.display = 'block';
                } else {
                    item.style.display = 'none';
                }
            });
        });
    }

    // 4. SPELLS DATABASE - generated from Paths, Spells, Lua requirements and native effect assets
    const spellCatalog = {"classes":[{"id":1,"key":"warrior","name":"Warrior","icon":"⚔️","paths":[{"id":1,"name":"Warrior","kind":"base","spells":[{"id":60102,"identifier":"w_interact_npc","name":"Interact","level":10,"mark":0,"requirements":["50 Gold"],"description":"Mantra ini memungkinkanmu berinteraksi dengan NPC tanpa klik mouse.","effect":0},{"id":1002,"identifier":"wolfs_fury","name":"Wolf's Fury","level":15,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Memanggil kekuatan serigala dalam dirimu. Effect: Base Damage x 2.","effect":70},{"id":60106,"identifier":"auto_swing","name":"Auto Swing","level":18,"mark":0,"requirements":["200 Biji Kenari","5 Biji Emas","25.000 Gold"],"description":"Selama durasi aktif, karakter akan menyerang otomatis.","effect":0},{"id":1003,"identifier":"bless","name":"Bless","level":18,"mark":0,"requirements":["80 Biji Kenari","5 Tanduk Rusa","80 Gold"],"description":"Menaikan grace!","effect":58},{"id":1004,"identifier":"backstab","name":"Backstab","level":20,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Menyerang musuh di belakang.","effect":2},{"id":1005,"identifier":"flank","name":"Flank","level":25,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Menyerang musuh di samping.","effect":59},{"id":1006,"identifier":"tigers_fury","name":"Tiger's Fury","level":30,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Memanggil kekuatan harimau pada dirimu! Kamu harus menggunakan Wolf's Fury terlebih dahulu. Effect: Base Damage x 3.","effect":71},{"id":1007,"identifier":"w_relief","name":"Relief","level":35,"mark":0,"requirements":["80 Biji Kenari","30 Daging Harimau","2 Bulu Rubah Cahaya","200 Gold"],"description":"Memulihkan sedikit darahmu.","effect":5},{"id":1009,"identifier":"enchant","name":"Enchant","level":45,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Masukkan energi ke dalam senjata Anda, yang akan menyebabkan Anda menghasilkan lebih banyak kerusakan.","effect":74},{"id":1010,"identifier":"potence","name":"Potence","level":50,"mark":0,"requirements":["80 Biji Kenari","1 Topi Perang","2 Kulit Harimau Agung","500 Gold"],"description":"Meningkatkan kemampuan mengayunkan senjata. Setiap 1 damage akan meningkatkan 1% dari kekuatan senjatamu.","effect":2},{"id":1011,"identifier":"slash","name":"Slash","level":55,"mark":0,"requirements":["10 Batu Amber","1 Pedang Do","5 Kulit Harimau Agung","1.000 Gold"],"description":"Menebas musuh didepanmu dengan kuat. Damage = 25% dari HP.","effect":200},{"id":1012,"identifier":"dragons_fury","name":"Dragon's Fury","level":62,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Memanggil kekuatan naga pada dirimu, Kamu harus menggunakan Tiger's Fury terlebih dahulu! Effect: Base Damage x 4.","effect":72},{"id":1013,"identifier":"infuse","name":"Infuse","level":65,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Menanamkan energi yang kuat ke senjata kamu, menyebabkan kamu menghasilkan lebih banyak kerusakan.","effect":74},{"id":1014,"identifier":"berserk","name":"Berserk","level":72,"mark":0,"requirements":["100 Biji Kenari","2 Maxcaliber","20 Batu Amber","5.000 Gold"],"description":"Menebas musuh didepanmu dengan kuat. Damage = 50% dari HP.","effect":200},{"id":1015,"identifier":"ingress","name":"Ingress","level":78,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Memberikan energi pada senjata untuk meningkatkan damage. Dapat digunakan kembali setelah berganti senjata meskipun Spirit Blade masih aktif.","effect":74},{"id":1016,"identifier":"soul_fly","name":"Soul Fly","level":80,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Sihir lanjutan dari Dragon's Fury Effect: Base Damage x 5.","effect":61},{"id":1017,"identifier":"vigor","name":"Vigor","level":90,"mark":0,"requirements":["1 Sayatan Dewa","2 Lipan Kering","2 Bangkai Lipan","10.000 Gold"],"description":"Memulihkan 500 darahmu.","effect":66},{"id":17,"identifier":"champion_old","name":"Champion Old","level":99,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Berkomunikasi dengan orang lain dalam satu server.","effect":3},{"id":1019,"identifier":"whirlwind","name":"Whirlwind","level":99,"mark":0,"requirements":["100 Biji Kenari","1 Electra","20 Amber Gelap","10.000 Gold"],"description":"Damage x2 dari Vita saat ini dengan mangabaikan armor , Hingga menyisakan 10 Vita tersisa.","effect":7}]},{"id":6,"name":"Barbarian","kind":"subpath","spells":[{"id":5100,"identifier":"bear_might","name":"Bear's Might","level":60,"mark":0,"requirements":["10 Tanduk Rusa","10 Hati Beruang","5 Ginseng","5.000 Gold"],"description":"Meningkatkan 10 otot yang kamu miliki.","effect":11},{"id":5101,"identifier":"mount_spell","name":"Mount","level":65,"mark":0,"requirements":["10 Biji Emas","5 Tanduk Rusa","10 Daging Kuda","1.000 Gold"],"description":"Memanggil kuda untuk di tunggangi, Untuk mempelajari ini kamu memerlukan:.","effect":3},{"id":5102,"identifier":"push","name":"Push","level":75,"mark":0,"requirements":["4 Ginseng Pegunungan","50 Hati Beruang","30 Daging Tikus","1.000 Gold"],"description":"Mendorong apa pun yang ada didepan mu!","effect":191},{"id":5103,"identifier":"wilderness_guise","name":"Wilderness Guise","level":82,"mark":0,"requirements":["10 Tanduk Rusa","1 Kompas Kayu"],"description":"Menyamar menjadi rusa.","effect":3},{"id":5104,"identifier":"bear_health","name":"Bear's Health","level":90,"mark":0,"requirements":["100 Hati Beruang","10 Daging Ayam","10.000 Gold"],"description":"Mengonsumsi hati beruang untuk menyembukan 25% dari Maksimal vita mu.","effect":66},{"id":5105,"identifier":"envigorate","name":"Envigorate","level":99,"mark":0,"requirements":["100 Hati Beruang","10 Ginseng Pegunungan","5 Biji Emas","10 Titik Bintang","3.000 Gold"],"description":"Heal terbaik warrior menyembuhkan 1250 Vita mu.","effect":66}]},{"id":11,"name":"Chongun","kind":"subpath","spells":[{"id":5106,"identifier":"tigers_might","name":"Tiger's Might","level":60,"mark":0,"requirements":["2 Pedang Besi","10 Daging Harimau","5 Kulit Harimau","2.500 Gold"],"description":"Meningkatkan 12 otot yang kamu miliki.","effect":11},{"id":5107,"identifier":"curse_protection","name":"Curse Protection","level":67,"mark":0,"requirements":["10 Kulit Harimau Merah","10 Daging Kelinci Segar","25 Daging Tikus","5.000 Gold"],"description":"Terlindung dari kutukan sementara.","effect":117},{"id":5108,"identifier":"evaluate_opponent","name":"Evaluate Opponent","level":75,"mark":0,"requirements":["10 Bulu Rubah Merah","10 Bulu Rubah Cahaya","10 Daging Ayam","8.000 Gold"],"description":"Melihat Vita dan Mana target yang lebih lemah darimu!","effect":88},{"id":5109,"identifier":"art_of_war","name":"Art of War","level":95,"mark":0,"requirements":["100 Batu Amber","2 Topi Perang","10 Batu Kecubung","25.000 Gold"],"description":"Memberi kekuatan pada senjata lebih tinggi dari ingress.","effect":173},{"id":5110,"identifier":"slaughter_chongun","name":"Slaugther","level":99,"mark":0,"requirements":["50.000 Gold","1 Pedang Api","1 Tameng Besi","1 Tameng Kayu","10 Biji Emas","100 Biji Kenari"],"description":"Serangan sekeliling. Damage = 20% dari HP.","effect":9}]},{"id":16,"name":"Do","kind":"subpath","spells":[{"id":5111,"identifier":"do_hear_footstep","name":"Hear Footstep","level":60,"mark":0,"requirements":["20 Amber Gelap","1 Mandau Besi","100 Daging Tikus","10.000 Gold"],"description":"Melihat yang tak terlihat.","effect":88},{"id":5112,"identifier":"increase_metabolism","name":"Increase Metabolism","level":75,"mark":0,"requirements":["10 Bulu Rubah","10 Ginseng Pegunungan","200 Biji Kenari","5.000 Gold"],"description":"Meningkatkan armor, might, & mengurangi damage yang di terima.","effect":110},{"id":5113,"identifier":"throw_weapon","name":"Throw Weapon","level":85,"mark":0,"requirements":["1 Electra","1 Maxcaliber","100 Daging Kelinci","7.500 Gold"],"description":"Serangan jarak jauh dengan kerusakan setara dengan mengamuk.","effect":6},{"id":5114,"identifier":"empower","name":"Empower","level":95,"mark":0,"requirements":["1 Senjata Paku","10 Titik Bintang","20 Hati Harimau","15.000 Gold"],"description":"Meningkatkan area serangan.","effect":171},{"id":5115,"identifier":"spirit_blade","name":"Spirit Blade","level":99,"mark":0,"requirements":["1 Senjata Paku","1 Pedang Besi","1 Tombak Kekuatan","5.000 Gold"],"description":"Meraih tingkatan raja senjata Mengurangi Mana Sebesar 0.05% setiap ayunan senjata.","effect":56}]},{"id":21,"name":"ChungRyong","kind":"subpath","spells":[{"id":5116,"identifier":"endure","name":"Endure","level":75,"mark":0,"requirements":["20 Hati Beruang","20 Hati Harimau","10 Ginseng Pegunungan","10 Ginseng","1 Ramuan Merah","15.000 Gold"],"description":"Memulihkan 750 darahmu.","effect":66},{"id":5117,"identifier":"spot_traps","name":"Spot Traps","level":92,"mark":0,"requirements":["10 Kompas Kayu","10 Kulit Harimau Agung","5.000 Gold"],"description":"Membuka mata batin. (Melihat hal yang biasanya tidak terlihat).","effect":88},{"id":5118,"identifier":"chungryong_rage","name":"ChungRyong Rage","level":99,"mark":0,"requirements":["1 Kunci ChungRyong","1 Senjata Paku","2 Selendang Sen","10 Biji Emas","50.000 Gold"],"description":"Memanggil kekuatan Chungryong ke dalam diri mu! Meningkatkan kekuatan pukulan Mengurangi armor pengguna.","effect":36}]}]},{"id":2,"key":"rogue","name":"Rogue","icon":"🗡️","paths":[{"id":2,"name":"Rogue","kind":"base","spells":[{"id":60103,"identifier":"r_interact_npc","name":"Interact","level":10,"mark":0,"requirements":["50 Gold"],"description":"Mantra ini memungkinkanmu berinteraksi dengan NPC tanpa klik mouse.","effect":0},{"id":2002,"identifier":"frisk","name":"Frisk","level":12,"mark":0,"requirements":["50 Biji Kenari","50 Gold"],"description":"Meneliti targetmu. Hanya bisa digunakan pada monster.","effect":88},{"id":2003,"identifier":"feral","name":"Feral","level":14,"mark":0,"requirements":["50 Biji Kenari","10 Daging Kelinci","100 Gold"],"description":"Menjelma menjadi binatang. (Kucing, Anjing, Babi).","effect":3},{"id":2004,"identifier":"r_might","name":"Might","level":15,"mark":0,"requirements":["50 Biji Kenari","20 Daging Ular","100 Gold"],"description":"Meningkatkan might +3.","effect":11},{"id":2005,"identifier":"judge","name":"Judge","level":17,"mark":0,"requirements":["70 Biji Kenari","30 30","150 Gold"],"description":"Mengamati / memeriksa kekuatan orang lain. (Might, Will, Grace, Dll).","effect":88},{"id":60107,"identifier":"r_auto_swing","name":"Auto Swing","level":18,"mark":0,"requirements":["200 Biji Kenari","5 Biji Emas","25.000 Gold"],"description":"Selama durasi aktif, karakter akan menyerang otomatis.","effect":0},{"id":2010,"identifier":"r_mend_wounds","name":"Mend Wounds","level":20,"mark":0,"requirements":["50 Biji Kenari","100 Gold"],"description":"Memulihkan 150 darahmu.","effect":5},{"id":2012,"identifier":"ignite","name":"Ignite","level":24,"mark":0,"requirements":["30 Biji Kenari","2 Batu Topas","5 Bulu Rubah Cahaya","200 Gold"],"description":"Serangan halilintar jarak jauh.","effect":4},{"id":2011,"identifier":"shadow_figure","name":"Shadow Figure","level":24,"mark":0,"requirements":["100 Biji Kenari","10 Bulu Rubah Merah","200 Gold"],"description":"Kemampuan menghindari serangan jarak dekat meningkat.","effect":21},{"id":2013,"identifier":"rodent","name":"Rodent","level":25,"mark":0,"requirements":["80 Biji Kenari","10 Daging Kelinci","100 Gold"],"description":"Menjelma menjadi binatang. (Kelinci/Tupai).","effect":3},{"id":2048,"identifier":"set_trap","name":"Set Trap","level":26,"mark":0,"requirements":["2 Daging Kelinci Segar","1 Pisang Ajaib","500 Gold"],"description":"Set trap mendapatkan mantra tambahan seiring naik level. Pemain hanya bisa terkena jebakan pemain lain di area PK. Untuk mempelajari mantra ini, Anda harus mengorbankan:.","effect":203},{"id":2015,"identifier":"spy","name":"Spy","level":28,"mark":0,"requirements":["100 Biji Kenari","15 Bulu Rubah","20 Daging Harimau","200 Gold"],"description":"Memeriksa status (Might, will, grace, armor, totem, gold) target yg lebih lemah darimu,.","effect":88},{"id":2017,"identifier":"gangrel","name":"Gangrel","level":33,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Mengubah bentuk menjadi binatang (Serigala/Rubah).","effect":3},{"id":2016,"identifier":"r_wolfs_fury","name":"Wolf's Fury","level":33,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Memanggil kekuatan serigala dalam dirimu. Effect: Base Damage x 2.","effect":70},{"id":2018,"identifier":"invisible","name":"Invisible","level":34,"mark":0,"requirements":["200 Biji Kenari","2 Daging Harimau","1 Ekor Rubah","400 Gold"],"description":"Kemampuan menghilang dari pandangan musuh atau orang lain. Meningkatkan damage saat menghilang.","effect":21},{"id":2019,"identifier":"r_approach","name":"Approach","level":35,"mark":0,"requirements":["100 Biji Kenari","10 Daging Harimau","100 Gold"],"description":"Menghampiri target yang berada didalam satu party.","effect":16},{"id":2024,"identifier":"ambush","name":"Ambush","level":38,"mark":0,"requirements":["180 Biji Kenari","1 Mata Pisau Rubah","40 Daging Harimau","400 Gold"],"description":"Saat dilemparkan, pengguna mantra akan melompati target yang dihadapinya. Berguna dalam pertempuran untuk menyerang bagian belakang hewan, yang lebih rentan dan menerima lebih banyak kerusakan. Untuk mempelajari mantra ini, Anda harus mengorbankan:.","effect":200},{"id":2025,"identifier":"beast","name":"Beast","level":40,"mark":0,"requirements":["80 Biji Kenari","20 Hati Beruang","20 Daging Harimau","100 Gold"],"description":"Menjelma menjadi binatang(Harimau/Beruang),.","effect":3},{"id":2027,"identifier":"amnesia","name":"Amnesia","level":43,"mark":0,"requirements":["50 Biji Kenari","20 Bulu Rubah","1 Koin Keberuntungan","2 Kulit Harimau Agung","200 Gold"],"description":"Menghapus ingatan musuh. (Hanya bekerja pada monster).","effect":34},{"id":2028,"identifier":"r_return_spell","name":"Return","level":45,"mark":0,"requirements":["100 Biji Kenari","100 Gold"],"description":"Kembali ke losmen kota asal mu.","effect":16},{"id":2029,"identifier":"r_recover","name":"Recover","level":48,"mark":0,"requirements":["10 Biji Kenari","10 Ginseng Pegunungan","300 Gold"],"description":"Memulihkan 200 darah targetmu.","effect":5},{"id":2030,"identifier":"desperate_attack","name":"Desperate Attack","level":50,"mark":0,"requirements":["200 Biji Kenari","1 Mandau Besi","10 Kulit Harimau Agung","100 Gold"],"description":"Menebas secepat kilat, serangan dari sisa Health saati ini Mengorbankan 50% Health Saat ini dan Seluruh Mana.","effect":7},{"id":2031,"identifier":"r_summon","name":"Summon","level":53,"mark":0,"requirements":["100 Biji Kenari","2 Batu Kecubung","500 Gold"],"description":"Memanggil target yang berada didalam satu party.","effect":16},{"id":2032,"identifier":"r_tigers_fury","name":"Tiger's Fury","level":56,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Memanggil kekuatan harimau pada dirimu! Kamu harus menggunakan Wolf's Fury terlebih dahulu. Effect: Base Damage x 3.","effect":71},{"id":2037,"identifier":"filch","name":"Filch","level":65,"mark":0,"requirements":["13 Biji Kenari","1 Pedang Besi","200 Gold"],"description":"Kemampuan mengambil barang dilantai dengan cepat.","effect":203},{"id":2042,"identifier":"drain","name":"Drain","level":80,"mark":0,"requirements":["19 Biji Kenari","10 Amber Gelap","5.000 Gold"],"description":"Menghisap darah musuhmu yang lemah Health di bawah 1.000.","effect":44},{"id":2043,"identifier":"slow","name":"Slow","level":85,"mark":0,"requirements":["1 Pedang Do","1 Ramuan Air","15 Daging Tikus","2 Amber Gelap","1 Kapak Hunang","3.000 Gold"],"description":"Memperlambat gerakan musuh.","effect":130},{"id":2044,"identifier":"seal_wounds","name":"Seal Wounds","level":90,"mark":0,"requirements":["10 Tanduk Rusa","20.000 Gold"],"description":"Memulihkan 500 darah.","effect":66},{"id":2047,"identifier":"lethal_strike","name":"Lethal Strike","level":99,"mark":0,"requirements":["1 Gelang Pembisik","1 Tombak Bekyun","1 Selendang Sen","5.000 Gold"],"description":"Serangan brutal kearah depan. Damage 50% Vita saat ini dan 2x Mana Saat ini.","effect":69},{"id":15,"identifier":"r_prince_charming","name":"Prince Charming","level":99,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Berkomunikasi dengan orang lain dalam satu server.","effect":3},{"id":2045,"identifier":"shadow_dance_old","name":"Shadow Dance Old","level":99,"mark":0,"requirements":["200 Biji Kenari","20 Amber Gelap","6.000 Gold"],"description":"Meningkatkan armor.","effect":70}]},{"id":7,"name":"Merchant","kind":"subpath","spells":[{"id":5200,"identifier":"merchant_dash","name":"Dash","level":60,"mark":0,"requirements":["1 Pedang Besi","1 Mandau Besi","1 Tombak Kekuatan","10.000 Gold"],"description":"Kemampuan bergerak lebih cepat.","effect":15},{"id":5201,"identifier":"merchant_fuddle","name":"Fuddle","level":72,"mark":0,"requirements":["2 Sayatan Kristal"],"description":"Mempengaruhi mental target!","effect":16},{"id":5204,"identifier":"bekyun_arrow","name":"Bekyun Arrow","level":93,"mark":0,"requirements":["1 Tombak Bekyun","10 Titik Bintang","10 Mawar","30.000 Gold"],"description":"Melempar senjata ke musuh di depan.","effect":7},{"id":5205,"identifier":"cutpurse","name":"Cutpurse","level":99,"mark":0,"requirements":["1 Pedang Besi","50.000 Gold"],"description":"Memaksa target untuk melepaskan equipments nya (Keberhasilan: 50%).","effect":144},{"id":5206,"identifier":"gamble","name":"Gamble","level":99,"mark":0,"requirements":["1 Tombak Kekuatan","50.000 Gold"],"description":"Pertaruhan nyawa saat PvP: jika berhasil, HP target tersisa 1; jika gagal, HP pengguna tersisa 1. Efek ini tetap berlaku meskipun ada buff pelindung. Mengonsumsi 1.000 MP dan 500 gold; cooldown 15 detik.","effect":170}]},{"id":12,"name":"Baekho","kind":"subpath","spells":[{"id":5219,"identifier":"baekho_dash","name":"Dash","level":60,"mark":0,"requirements":["1 Mandau Besi","1 Pedang Besi","10 Kulit Harimau Merah","3.000 Gold"],"description":"Kemampuan bergerak lebih cepat.","effect":15},{"id":5227,"identifier":"baekho_peace","name":"Peace","level":83,"mark":0,"requirements":["10 Ramuan Merah","1 Jus Lintah","4.000 Gold"],"description":"Berdamai dengan target.","effect":3},{"id":5208,"identifier":"baekho_cunning","name":"Baekho's Cunning","level":99,"mark":0,"requirements":["1 Kunci Baekho","1 Senjata Darah","2 Azimat Koin Perak","10 Biji Emas","5.000 Gold"],"description":"Memanggil kekuatan Baekho ke dalam diri mu! Meningkatkan kekuatan pukulan.","effect":35}]},{"id":17,"name":"Spy","kind":"subpath","spells":[{"id":5209,"identifier":"seem","name":"Seem","level":60,"mark":0,"requirements":["20 Batu Amber","20 Amber Gelap","1 Mata Pedang Bulan","5.000 Gold"],"description":"Menyamar serupa target.","effect":15},{"id":5220,"identifier":"spy_hear_footstep","name":"Hear Footstep","level":68,"mark":0,"requirements":["10 Amber Gelap","50 Bulu Rubah","100 Daging Tikus","10.000 Gold"],"description":"Menampakkan orang yang tidak terlihat.","effect":88},{"id":5210,"identifier":"assess_opponent","name":"Assess Opponent","level":72,"mark":0,"requirements":["1 Mata Pedang Bulan","100 Daging Tikus","20 Daging Ayam","10.000 Gold"],"description":"Mengintip HP MP orang lain.","effect":88},{"id":5211,"identifier":"assassinate","name":"Assasinate","level":95,"mark":0,"requirements":["1 Duri Besi","1 Mata Pedang Bulan","2 Pedang Besi"],"description":"Menyerang dengan 80% vita saat ini dari jarak dekat.","effect":105},{"id":5229,"identifier":"assassin_trap","name":"Assassin's Trap","level":95,"mark":0,"requirements":["50.000 Gold","1 Kunci ChungRyong","1 Kunci Baekho","1 Kunci JuJak","1 Kunci HyunMoo","1 Gelang Pembisik"],"description":"Trap Stun 5 detik terhadap musuh.","effect":203},{"id":5213,"identifier":"tranquil_symphony","name":"Tranquil Symphony","level":95,"mark":0,"requirements":["1 Senjata Darah","1 Pedang Besi","150 Daging Tikus","25.000 Gold"],"description":"Menyanyikan lagu penyembuhan 10% Health & 5% Magic Selama 20 Detik Membutuhkan Bulu beruang untuk bisa menggunakan mantera ini.","effect":203}]},{"id":22,"name":"Shadow","kind":"subpath","spells":[{"id":5202,"identifier":"shadow_fuddle","name":"Fuddle","level":60,"mark":0,"requirements":["50 Bulu Rubah","10 Biji Kenari","5 Kompas Kayu","2.000 Gold"],"description":"Mempengaruhi mental target!","effect":16},{"id":5214,"identifier":"shadow","name":"Shadow","level":67,"mark":0,"requirements":["150 Daging Tikus","10 Daging Ayam","10 Kulit Harimau Agung","6.000 Gold"],"description":"Kemampuan Menghilang dan kebal terhadap semua serangan dalam beberapa detik.","effect":103},{"id":5215,"identifier":"shade","name":"Shade","level":72,"mark":0,"requirements":["30 Batu Amber","7.500 Gold"],"description":"Membuat target menghilang.","effect":21},{"id":5218,"identifier":"shadow_hear_footstep","name":"Hear Footstep","level":88,"mark":0,"requirements":["1 Pedang Do","20.000 Gold"],"description":"Menampakkan orang yang tidak terlihat.","effect":88},{"id":5216,"identifier":"burst","name":"Burst","level":95,"mark":0,"requirements":["1 Tameng Air","1 Tameng Petir","40.000 Gold"],"description":"Lompat hingga 3 petak ke depan. Mengonsumsi 100 MP. Cooldown 1 detik hanya di map BOE/Carnage dan Selatan vs Utara (SVU).","effect":221}]}]},{"id":3,"key":"mage","name":"Mage","icon":"⚡","paths":[{"id":3,"name":"Mage","kind":"base","spells":[{"id":3003,"identifier":"baekho_surge","name":"Baekho Surge","level":6,"mark":0,"requirements":["Totem Baekho","10 Biji Kenari","1 Book","10 Gold"],"description":"Serangan satu target, tingkat 1, untuk totem Baekho. Mengonsumsi 5 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":40},{"id":3004,"identifier":"chungryong_ray","name":"Chungryong Ray","level":6,"mark":0,"requirements":["Totem ChungRyong","10 Biji Kenari","1 Book","10 Gold"],"description":"Serangan satu target, tingkat 1, untuk totem ChungRyong. Mengonsumsi 5 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":27},{"id":3002,"identifier":"hyunmoo_snow","name":"Hyunmoo Snow","level":6,"mark":0,"requirements":["Totem HyunMoo","10 Biji Kenari","1 Book","10 Gold"],"description":"Serangan satu target, tingkat 1, untuk totem HyunMoo. Mengonsumsi 5 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":23},{"id":3001,"identifier":"jujak_fire","name":"Jujak Fire","level":6,"mark":0,"requirements":["Totem JuJak","10 Biji Kenari","1 Book","10 Gold"],"description":"Serangan satu target, tingkat 1, untuk totem JuJak. Mengonsumsi 5 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":45},{"id":60104,"identifier":"m_interact_npc","name":"Interact","level":10,"mark":0,"requirements":["50 Gold"],"description":"Mantra ini memungkinkanmu berinteraksi dengan NPC tanpa klik mouse.","effect":0},{"id":3006,"identifier":"return_spell","name":"Return","level":10,"mark":0,"requirements":["10 Biji Kenari","50 Gold"],"description":"Kembali ke losmen kota asal mu.","effect":16},{"id":3007,"identifier":"harden_armor","name":"Harden Armor","level":13,"mark":0,"requirements":["60 Biji Kenari","1 Biji Emas","80 Gold"],"description":"Meningkatkan armor targetmu.","effect":110},{"id":3010,"identifier":"baekho_death_realm","name":"Baekho Death Realm","level":14,"mark":0,"requirements":["Totem Baekho","50 Biji Kenari","1 Ink"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 1, untuk totem Baekho. Mengonsumsi 40 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":40},{"id":3011,"identifier":"chung_tornado","name":"Chung Tornado","level":14,"mark":0,"requirements":["Totem ChungRyong","50 Biji Kenari","1 Ink"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 1, untuk totem ChungRyong. Mengonsumsi 40 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":27},{"id":3009,"identifier":"hyun_deathstorm","name":"Hyun Deathstorm","level":14,"mark":0,"requirements":["Totem HyunMoo","50 Biji Kenari","1 Ink"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 1, untuk totem HyunMoo. Mengonsumsi 40 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":23},{"id":3008,"identifier":"jujak_holyfire","name":"Jujak Holyfire","level":14,"mark":0,"requirements":["Totem JuJak","50 Biji Kenari","1 Ink"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 1, untuk totem JuJak. Mengonsumsi 40 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":45},{"id":3015,"identifier":"baekho_disaster","name":"Baekho Disaster","level":16,"mark":0,"requirements":["Totem Baekho","70 Biji Kenari","20 Daging Tikus","50 Gold"],"description":"Serangan satu target, tingkat 2, untuk totem Baekho. Mengonsumsi 15 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":41},{"id":3016,"identifier":"chung_thunderbolt","name":"Chung Thunderbolt","level":16,"mark":0,"requirements":["Totem ChungRyong","70 Biji Kenari","20 Daging Tikus","50 Gold"],"description":"Serangan satu target, tingkat 2, untuk totem ChungRyong. Mengonsumsi 15 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":28},{"id":3014,"identifier":"hyunmoo_deathrain","name":"Hyunmoo Deathrain","level":16,"mark":0,"requirements":["Totem HyunMoo","70 Biji Kenari","20 Daging Tikus","50 Gold"],"description":"Serangan satu target, tingkat 2, untuk totem HyunMoo. Mengonsumsi 15 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":24},{"id":3013,"identifier":"jujak_inferno","name":"Jujak Inferno","level":16,"mark":0,"requirements":["Totem JuJak","70 Biji Kenari","20 Daging Tikus","50 Gold"],"description":"Serangan satu target, tingkat 2, untuk totem JuJak. Mengonsumsi 15 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":46},{"id":3012,"identifier":"lay_hands","name":"Lay Hands","level":16,"mark":0,"requirements":["200 Gold"],"description":"Memulihkan 100 darahmu.","effect":5},{"id":3017,"identifier":"might","name":"Might","level":17,"mark":0,"requirements":["500 Gold"],"description":"Meningkatkan might +3.","effect":11},{"id":60108,"identifier":"p_auto_swing","name":"Auto Swing","level":18,"mark":0,"requirements":["200 Biji Kenari","5 Biji Emas","25.000 Gold"],"description":"Selama durasi aktif, karakter akan menyerang otomatis.","effect":0},{"id":3018,"identifier":"mend_wounds","name":"Mend Wounds","level":18,"mark":0,"requirements":["50 Biji Kenari","1 Ginseng","50 Gold"],"description":"Memulihkan 200 darahmu.","effect":5},{"id":3019,"identifier":"valor","name":"Valor","level":19,"mark":0,"requirements":["20 Daging Ular","100 Gold"],"description":"Meningkatkan 3 Might targetmu.","effect":11},{"id":3020,"identifier":"approach","name":"Approach","level":20,"mark":0,"requirements":["50 Biji Kenari","20 Daging Ular","50 Gold"],"description":"Menghampiri target dalam satu party.","effect":16},{"id":3021,"identifier":"relief","name":"Relief","level":23,"mark":0,"requirements":["50 Biji Kenari","10 Daging Ular","1 Ginseng Pegunungan","50 Gold"],"description":"Memulihkan 200 darahmu.","effect":5},{"id":3024,"identifier":"baekho_revenge","name":"Baekho Revenge","level":24,"mark":0,"requirements":["Totem Baekho","30 Biji Kenari","2 Kulit Suci","10 Daging Ular Segar","50 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 2, untuk totem Baekho. Mengonsumsi 60 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":41},{"id":3025,"identifier":"chungryong_typhoon","name":"Chungryong Typhoon","level":24,"mark":0,"requirements":["Totem ChungRyong","30 Biji Kenari","2 Kulit Suci","10 Daging Ular Segar","50 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 2, untuk totem ChungRyong. Mengonsumsi 60 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":28},{"id":3023,"identifier":"hyun_ice_bomb","name":"Hyun Ice Bomb","level":24,"mark":0,"requirements":["Totem HyunMoo","30 Biji Kenari","2 Kulit Suci","10 Daging Ular Segar","50 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 2, untuk totem HyunMoo. Mengonsumsi 60 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":24},{"id":3022,"identifier":"jujak_fireclaw","name":"Jujak Fireclaw","level":24,"mark":0,"requirements":["Totem JuJak","30 Biji Kenari","2 Kulit Suci","10 Daging Ular Segar","50 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 2, untuk totem JuJak. Mengonsumsi 60 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":46},{"id":3026,"identifier":"purge","name":"Purge","level":25,"mark":0,"requirements":["60 Biji Kenari","10 Tanduk Rusa","1 Ginseng Pegunungan","100 Gold"],"description":"Menghilangkan efek venom / vex pada target.","effect":22},{"id":3027,"identifier":"recover","name":"Recover","level":27,"mark":0,"requirements":["80 Biji Kenari","20 Tanduk Rusa","1 Ginseng","100 Gold"],"description":"Memulihkan 200 darah targetmu.","effect":5},{"id":3028,"identifier":"summon","name":"Summon","level":30,"mark":0,"requirements":["80 Biji Kenari","1 Maxcaliber","10 Batu Amber","10 Daging Ular","50 Gold"],"description":"Memanggil target yang berada di dalam satu party.","effect":16},{"id":3032,"identifier":"baekho_cataclysm","name":"Baekho Cataclysm","level":31,"mark":0,"requirements":["Totem Baekho","70 Biji Kenari","10 Daging Harimau"],"description":"Serangan satu target, tingkat 3, untuk totem Baekho. Mengonsumsi 45 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":42},{"id":3033,"identifier":"chungryong_slice","name":"Chungryong Slice","level":31,"mark":0,"requirements":["Totem ChungRyong","70 Biji Kenari","10 Daging Harimau"],"description":"Serangan satu target, tingkat 3, untuk totem ChungRyong. Mengonsumsi 45 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":29},{"id":3029,"identifier":"cure_paralysis","name":"Cure Paralysis","level":31,"mark":0,"requirements":["60 Biji Kenari","5 Bulu Rubah","50 Gold"],"description":"Menghilangkan efek 'Paralyze' targetmu.","effect":10},{"id":3031,"identifier":"hyunmoo_blaspheme","name":"Hyunmoo Blaspheme","level":31,"mark":0,"requirements":["Totem HyunMoo","70 Biji Kenari","10 Daging Harimau"],"description":"Serangan satu target, tingkat 3, untuk totem HyunMoo. Mengonsumsi 45 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":25},{"id":3030,"identifier":"jujak_blaze","name":"Jujak Blaze","level":31,"mark":0,"requirements":["Totem JuJak","70 Biji Kenari","10 Daging Harimau"],"description":"Serangan satu target, tingkat 3, untuk totem JuJak. Mengonsumsi 45 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":47},{"id":3034,"identifier":"sanctuary","name":"Sanctuary","level":32,"mark":0,"requirements":["70 Biji Kenari","1 Topi Perang","20 Daging Harimau","200 Gold"],"description":"Mengurangi semua kerusakan yang diterima sebesar 40%.","effect":11},{"id":3035,"identifier":"invoke","name":"Invoke","level":34,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Mengorbankan darahmu untuk memulihkan MP.","effect":11},{"id":3036,"identifier":"heal","name":"Heal","level":35,"mark":0,"requirements":["5.000 Biji Kenari","Bulu Rubah","Hati Beruang"],"description":"Memulihkan 500 darahmu.","effect":66},{"id":3039,"identifier":"baekho_bloodline","name":"Baekho Bloodline","level":36,"mark":0,"requirements":["Totem Baekho","100 Biji Kenari","10 Bulu Rubah","5 Ekor Rubah","100 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 3, untuk totem Baekho. Mengonsumsi 180 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":42},{"id":3040,"identifier":"death_lighting","name":"Death Lighting","level":36,"mark":0,"requirements":["Totem ChungRyong","100 Biji Kenari","10 Bulu Rubah","5 Ekor Rubah","100 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 3, untuk totem ChungRyong. Mengonsumsi 180 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":29},{"id":3038,"identifier":"hyun_waterstorm","name":"Hyun Waterstorm","level":36,"mark":0,"requirements":["Totem HyunMoo","100 Biji Kenari","10 Bulu Rubah","5 Ekor Rubah","100 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 3, untuk totem HyunMoo. Mengonsumsi 180 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":25},{"id":3037,"identifier":"jujak_hellraiser","name":"Jujak Hellraiser","level":36,"mark":0,"requirements":["Totem JuJak","100 Biji Kenari","10 Bulu Rubah","5 Ekor Rubah","100 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 3, untuk totem JuJak. Mengonsumsi 180 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":47},{"id":3042,"identifier":"remove_curse","name":"Remove Curse","level":43,"mark":0,"requirements":["50 Biji Kenari","10 Bulu Rubah","200 Gold"],"description":"Menghilangkan efek kutukan(Vex) pada target.","effect":22},{"id":3045,"identifier":"baekho_in_hell","name":"Baekho In Hell","level":45,"mark":0,"requirements":["Totem Baekho","50 Biji Kenari","1 Mandau Besi","500 Gold"],"description":"Serangan satu target, tingkat 4, untuk totem Baekho. Mengonsumsi 75 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":43},{"id":3046,"identifier":"chungryong_cyclone","name":"Chungryong Cyclone","level":45,"mark":0,"requirements":["Totem ChungRyong","50 Biji Kenari","1 Mandau Besi","500 Gold"],"description":"Serangan satu target, tingkat 4, untuk totem ChungRyong. Mengonsumsi 75 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":30},{"id":3044,"identifier":"hyun_blizzard","name":"Hyun Blizzard","level":45,"mark":0,"requirements":["Totem HyunMoo","50 Biji Kenari","1 Mandau Besi","500 Gold"],"description":"Serangan satu target, tingkat 4, untuk totem HyunMoo. Mengonsumsi 75 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":26},{"id":3043,"identifier":"jujak_abomination","name":"Jujak Abomination","level":45,"mark":0,"requirements":["Totem JuJak","50 Biji Kenari","1 Mandau Besi","500 Gold"],"description":"Serangan satu target, tingkat 4, untuk totem JuJak. Mengonsumsi 75 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":48},{"id":3081,"identifier":"m_revitalize","name":"Revitalize","level":45,"mark":0,"requirements":["20 Biji Kenari","10 Hati Beruang","1 Cincin Merah Tua"],"description":"Heal 1000 Hp target.","effect":66},{"id":3047,"identifier":"venom","name":"Venom","level":50,"mark":0,"requirements":["70 Biji Kenari","3 Daging Ular Segar","200 Gold"],"description":"Meracuni targetmu.","effect":14},{"id":3048,"identifier":"vex","name":"Vex","level":55,"mark":0,"requirements":["70 Biji Kenari","1 Koin Keberuntungan","10 Kulit Harimau Agung","250 Gold"],"description":"Mengurangi daya armor target 30%:.","effect":13},{"id":3049,"identifier":"blind","name":"Blind","level":58,"mark":0,"requirements":["80 Biji Kenari","2 Batu Amber","400 Gold"],"description":"Membutakan monster atau lawan PvP selama 10 detik. Tidak dapat digunakan pada diri sendiri atau anggota party. Mengonsumsi 100 MP; cooldown 30 detik.","effect":1},{"id":3050,"identifier":"paralyze","name":"Paralyze","level":60,"mark":0,"requirements":["300 Gold","70 Biji Kenari","1 Makanan Dewa","10 Kulit Harimau Agung"],"description":"Melumpuhkan target sementara waktu. (Hanya bekerja pada monster.).","effect":1},{"id":3059,"identifier":"baekho_deathsoul","name":"Baekho Deathsoul","level":62,"mark":0,"requirements":["Totem Baekho","100 Biji Kenari","1 Amber Gelap","2.000 Gold"],"description":"Serangan satu target, tingkat 5, untuk totem Baekho. Mengonsumsi 150 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":43},{"id":3060,"identifier":"calamity_of_chungryong","name":"Calamity of Chungryong","level":62,"mark":0,"requirements":["Totem ChungRyong","100 Biji Kenari","1 Amber Gelap","2.000 Gold"],"description":"Serangan satu target, tingkat 5, untuk totem ChungRyong. Mengonsumsi 150 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":30},{"id":3054,"identifier":"chung_ryong_blast","name":"Chung Ryong Blast","level":62,"mark":0,"requirements":["Totem ChungRyong","70 Biji Kenari","1 Batu Amber","500 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 4, untuk totem ChungRyong. Mengonsumsi 300 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":30},{"id":3052,"identifier":"hyun_death_ice","name":"Hyun Death Ice","level":62,"mark":0,"requirements":["Totem HyunMoo","70 Biji Kenari","1 Batu Amber","500 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 4, untuk totem HyunMoo. Mengonsumsi 300 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":26},{"id":3051,"identifier":"jujak_bloodfire","name":"Jujak Bloodfire","level":62,"mark":0,"requirements":["Totem JuJak","70 Biji Kenari","1 Batu Amber","500 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 4, untuk totem JuJak. Mengonsumsi 300 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":48},{"id":3053,"identifier":"lava_of_baekho","name":"Lava of Baekho","level":62,"mark":0,"requirements":["Totem Baekho","70 Biji Kenari","1 Batu Amber","500 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 4, untuk totem Baekho. Mengonsumsi 300 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":43},{"id":3058,"identifier":"stormbringer","name":"Stormbringer","level":62,"mark":0,"requirements":["Totem HyunMoo","100 Biji Kenari","1 Amber Gelap","2.000 Gold"],"description":"Serangan satu target, tingkat 5, untuk totem HyunMoo. Mengonsumsi 150 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":26},{"id":3055,"identifier":"confuse","name":"Confuse","level":65,"mark":0,"requirements":["1 Otak Kematian","2 Batu Amber","90 Biji Kenari","600 Gold"],"description":"Membuat targetmu kebingungan dan menyerang monster lainnya.","effect":1},{"id":3056,"identifier":"sleep_spell","name":"Sleep","level":70,"mark":0,"requirements":["1 Mata Pisau Rubah","10 Amber Gelap","100 Gold"],"description":"Menghentikan gerakan musuh. Damage selanjutnya akan menjadi 1.3 kali lebih kuat. (Sihir hanya bekerja pada monster.).","effect":33},{"id":3057,"identifier":"jujak_firestorm","name":"Jujak Firestorm","level":74,"mark":0,"requirements":["Totem JuJak","100 Biji Kenari","1 Amber Gelap","2.000 Gold"],"description":"Serangan satu target, tingkat 5, untuk totem JuJak. Mengonsumsi 150 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":48},{"id":3061,"identifier":"doze","name":"Doze","level":80,"mark":0,"requirements":["5 Ramuan Air","5 Amber Gelap","1 Kapak Hunang","1.000 Gold"],"description":"Menghentikan gerakan musuh. Damage selanjutnya menjadi 1.3 kali lebih kuat.","effect":33},{"id":3064,"identifier":"angel_of_death","name":"Angel of Death","level":85,"mark":0,"requirements":["Totem Baekho","100 Biji Kenari","2 Amber Gelap","2.000 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 5, untuk totem Baekho. Mengonsumsi 500 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":43},{"id":3065,"identifier":"call_of_thunder","name":"Call of Thunder","level":85,"mark":0,"requirements":["Totem ChungRyong","100 Biji Kenari","2 Amber Gelap","2.000 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 5, untuk totem ChungRyong. Mengonsumsi 500 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":30},{"id":3062,"identifier":"jujak_massacre","name":"Jujak Massacre","level":85,"mark":0,"requirements":["Totem JuJak","100 Biji Kenari","2 Amber Gelap","2.000 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 5, untuk totem JuJak. Mengonsumsi 500 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":48},{"id":3063,"identifier":"water_of_death","name":"Water of Death","level":85,"mark":0,"requirements":["Totem HyunMoo","100 Biji Kenari","2 Amber Gelap","2.000 Gold"],"description":"Serangan area pada empat petak di depan, belakang, kiri, dan kanan pengguna, tingkat 5, untuk totem HyunMoo. Mengonsumsi 500 MP. Damage dipengaruhi Wisdom equipment dan pertahanan target.","effect":26},{"id":3066,"identifier":"rejuvenate","name":"Rejuvenate","level":90,"mark":0,"requirements":["10.000 Gold"],"description":"Memulihkan darah 1000.","effect":66},{"id":3071,"identifier":"hell_fire","name":"Hell Fire","level":99,"mark":0,"requirements":["10 Titik Bintang","10 Amber Gelap","1 Tongkat Bintang","9.000 Gold"],"description":"Membakar targetmu dengan api neraka. Damage = 1.5x dari mana saat ini.","effect":112},{"id":14,"identifier":"sage_old","name":"Sage Old","level":99,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Berkomunikasi dengan orang lain dalam satu server.","effect":3}]},{"id":8,"name":"JuJak","kind":"subpath","spells":[{"id":5300,"identifier":"fissure","name":"Fissure","level":60,"mark":0,"requirements":["120 Daging Tikus","20 Daging Ayam","1 Mandau Besi","2.000 Gold"],"description":"Menyerang musuh dengan lava panas sebesar 80% magic saat ini.","effect":8},{"id":5301,"identifier":"lava_surge","name":"Lava Surge","level":65,"mark":0,"requirements":["120 Daging Tikus","20 Daging Ayam","1 Mandau Besi","3.000 Gold"],"description":"Membakar lawan dengan lava panas dari seluruh magic saat ini.","effect":8},{"id":5302,"identifier":"gather_spirit","name":"Gather Spirit","level":78,"mark":0,"requirements":["10 Serbuk Es","5 Sayatan Kristal","3 Batu Kecubung","2.000 Gold"],"description":"Meningkatkan damage 10% Hell Fire.","effect":116},{"id":5303,"identifier":"volcanic_blast","name":"Volcanic Blast","level":92,"mark":0,"requirements":["120 Daging Tikus","20 Daging Ayam","1 Mandau Besi","4.000 Gold"],"description":"Memanggil lahar panas.","effect":8},{"id":5304,"identifier":"jujak_evocation","name":"Jujak Evocation","level":99,"mark":0,"requirements":["1 Kunci JuJak","1 Senjata Gelombang","2 Air Suci","10 Biji Emas","50.000 Gold"],"description":"Meningkatkan Max HP sebesar 170% setiap kali di cast.","effect":208}]},{"id":13,"name":"Geomancer","kind":"subpath","spells":[{"id":5305,"identifier":"goodearth","name":"Goodearth","level":60,"mark":0,"requirements":["1 Pedang Besi","1 Mandau Besi","2.000 Gold"],"description":"Membelah tanah untuk menghalangi pergerakan lawan.","effect":129},{"id":5306,"identifier":"green_potion","name":"Green Potion","level":72,"mark":0,"requirements":["50 Jeruk Batu","1 Daging Ular Segar","1.000 Gold"],"description":"Menciptakan ramuan geomancer dari jeruk batu dan daging ular segar.","effect":173},{"id":5307,"identifier":"ice_storm","name":"Ice Storm","level":82,"mark":0,"requirements":["10 Amber Putih","10 Amber Kuning","10.000 Gold"],"description":"Memanggil badai salju.","effect":25},{"id":5308,"identifier":"hail_storm","name":"Hail Storm","level":88,"mark":0,"requirements":["10 Amber Putih","10 Amber Kuning","5 Amber Merah","15.000 Gold"],"description":"Membekukan target di sekitar dengan badai salju.","effect":26},{"id":5309,"identifier":"deep_sleep","name":"Deep Sleep","level":96,"mark":0,"requirements":["1 Senjata Gelombang","150 Daging Tikus","5 Biji Emas","30.000 Gold"],"description":"Membuat target tertidur pulas. Damage selanjutnya adalah 1.5x.","effect":212}]},{"id":18,"name":"Shaman","kind":"subpath","spells":[{"id":5310,"identifier":"bless_food","name":"Bless Food","level":60,"mark":0,"requirements":["10 Kulit Suci","1 Ramuan Merah","1 Ramuan Hijau","1.000 Gold"],"description":"Regen 5000 HP setiap 3 detik.","effect":203},{"id":5311,"identifier":"bless_drink","name":"Bless  Drink","level":65,"mark":0,"requirements":["10 Kulit Suci","1 Ramuan Merah","1 Ramuan Hijau","1.000 Gold"],"description":"Regen 2500 mana setiap 3 detik.","effect":203},{"id":5312,"identifier":"restore_spirit","name":"Restore Spirit","level":92,"mark":0,"requirements":["10 Ginseng Pegunungan","10 Ginseng","10 Hati Beruang","10 Hati Harimau","1 Ramuan Air","20.000 Gold"],"description":"Memulihkan diri sendiri 900 vita.","effect":66},{"id":5313,"identifier":"phoenix_flames","name":"Phoenix Flames","level":95,"mark":0,"requirements":["1 Taring Api","1 Cincin Suci","10 Titik Bintang","3.000 Gold"],"description":"Serangan bara di sekeliling kita.","effect":8},{"id":5314,"identifier":"invincibility","name":"Invincibility","level":99,"mark":0,"requirements":["1 Senjata Gelombang","1 Tongkat Bintang","1 Tongkat Sadis","1 Cincin Merah Tua","1 Kompas Kayu","30.000 Gold"],"description":"Membuatmu kebal sementara waktu.","effect":173}]},{"id":23,"name":"Diviner","kind":"subpath","spells":[{"id":5315,"identifier":"divine_time","name":"Divines  Time","level":60,"mark":0,"requirements":["1 Ink","1 Book","1 Kompas Kayu","1.000 Gold"],"description":"Menghintikan waktu di sekitar.","effect":144},{"id":5203,"identifier":"hear_footstep","name":"Hear Footstep","level":77,"mark":0,"requirements":["1 Cincin Merah Tua","20 Amber Gelap","1.000 Gold"],"description":"Melihat yang tak terlihat.","effect":88},{"id":5317,"identifier":"darken_fate","name":"Darken Fate","level":78,"mark":0,"requirements":["1 Pemukul Goblin","2.000 Gold"],"description":"Memberikan kegelapan pada target.","effect":149},{"id":5316,"identifier":"vanish2","name":"Vanish","level":83,"mark":0,"requirements":["2 Amber Putih","2 Amber Kuning","2 Amber Merah","10.000 Gold"],"description":"Kemampuan untuk menghilangkan diri.","effect":21},{"id":5318,"identifier":"seal_fate","name":"Seal Fate","level":95,"mark":0,"requirements":["1 Pedang Besi","10 Kulit Harimau","3.000 Gold"],"description":"Segel target membuatnya tidak bisa bergerak atau mengeluarkan mantra apa pun.","effect":91}]}]},{"id":4,"key":"poet","name":"Poet","icon":"🌿","paths":[{"id":4,"name":"Poet","kind":"base","spells":[{"id":4001,"identifier":"p_lay_hands","name":"Lay Hands","level":6,"mark":0,"requirements":["20 Biji Kenari","10 Daging Kelinci"],"description":"Memulihkan 100 hp target.","effect":5},{"id":60105,"identifier":"p_interact_npc","name":"Interact","level":10,"mark":0,"requirements":["50 Gold"],"description":"Mantra ini memungkinkanmu berinteraksi dengan NPC tanpa klik mouse.","effect":0},{"id":4018,"identifier":"p_return_spell","name":"Return","level":10,"mark":0,"requirements":["100 Gold"],"description":"Kembali ke losmen kota asal mu.","effect":16},{"id":4006,"identifier":"p_invoke","name":"Invoke","level":14,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Menukarkan darah dengan MP.","effect":11},{"id":4007,"identifier":"p_recover","name":"Recover","level":15,"mark":0,"requirements":["50 Biji Kenari","100 Gold"],"description":"Memulihkan 400 darah targetmu.","effect":5},{"id":60109,"identifier":"m_auto_swing","name":"Auto Swing","level":18,"mark":0,"requirements":["200 Biji Kenari","5 Biji Emas","25.000 Gold"],"description":"Selama durasi aktif, karakter akan menyerang otomatis.","effect":0},{"id":4008,"identifier":"p_purge","name":"Purge","level":18,"mark":0,"requirements":["50 Biji Kenari","10 Daging Ular","100 Gold"],"description":"Menghilangkan efek racun pada target.","effect":22},{"id":4009,"identifier":"p_harden_armor","name":"Harden Armor","level":22,"mark":0,"requirements":["60 Biji Kenari","20 Daging Ular","100 Gold"],"description":"Meningkatkan armor untuk sementara waktu.","effect":110},{"id":4010,"identifier":"vital_spark","name":"Vital Spark","level":23,"mark":0,"requirements":["50 Biji Kenari","100 Gold"],"description":"Memulihkan 100 hp anggota party yang berada di sekitar mu.","effect":5},{"id":4011,"identifier":"p_sanctuary","name":"Sanctuary","level":24,"mark":0,"requirements":["80 Biji Kenari","10 Hati Beruang"],"description":"Mengurangi 40% damage yang diterima.","effect":11},{"id":4012,"identifier":"p_remove_curse","name":"Remove Curse","level":25,"mark":0,"requirements":["100 Biji Kenari","60 Daging Kelinci","100 Gold"],"description":"Menghilangkan kutukan target.","effect":22},{"id":3097,"identifier":"barrier","name":"Barrier","level":27,"mark":0,"requirements":["70 Biji Kenari","20 Bulu Rubah Cahaya","5 Kulit Harimau Agung","500 Gold"],"description":"Membuat pelindung tak terlihat di tubuhmu (Mengurangi 20% damage yang akan diterima).","effect":228},{"id":4014,"identifier":"p_valor","name":"Valor","level":27,"mark":0,"requirements":["10 Tanduk Rusa","20 Daging Ular","100 Gold"],"description":"Meningkatkan might +3.","effect":11},{"id":4016,"identifier":"p_approach","name":"Approach","level":30,"mark":0,"requirements":["10 Biji Kenari","1 Biji Emas","100 Gold"],"description":"Berpindah tempat ke anggota party yang lebih lemah darimu.","effect":16},{"id":4015,"identifier":"p_heal","name":"Heal","level":30,"mark":0,"requirements":["40 Biji Kenari","10 Daging Ular"],"description":"Memulihkan 500 darah targetmu.","effect":66},{"id":4017,"identifier":"annoint","name":"Annoint","level":33,"mark":0,"requirements":["30 Biji Kenari","5 Tanduk Rusa","100 Gold"],"description":"Memulihkan 400 Hp seluruh anggota party yang berada di sekitarmu.","effect":5},{"id":4019,"identifier":"p_summon","name":"Summon","level":38,"mark":0,"requirements":["70 Biji Kenari","100 Gold"],"description":"Memanggil target(Anggota Party) untuk menghampirimu.","effect":16},{"id":4020,"identifier":"remove_veil","name":"Remove Veil","level":39,"mark":0,"requirements":["20 Biji Kenari","1 Batu Kecubung","100 Gold"],"description":"Menghilangkan efek buta (Blind) pada target.","effect":22},{"id":4021,"identifier":"p_cure_paralysis","name":"Cure Paralysis","level":40,"mark":0,"requirements":["50 Biji Kenari","1 Daging Ular Segar","100 Gold"],"description":"Menghilangkan efek paralyze pada target.","effect":10},{"id":4023,"identifier":"steed","name":"Steed","level":42,"mark":0,"requirements":["200 Biji Kenari","10 Tanduk Rusa","100 Gold"],"description":"Panggil kuda untuk ditunggangi.","effect":3},{"id":4024,"identifier":"revitalize","name":"Revitalize","level":45,"mark":0,"requirements":["20 Biji Kenari","10 Hati Beruang","1 Cincin Merah Tua"],"description":"Memulihkan 1000 Hp target.","effect":66},{"id":4025,"identifier":"inspiration","name":"Inspiration","level":50,"mark":0,"requirements":["1 Mawar Rapuh","1.000 Gold"],"description":"Mengambil Mana target hingga maksimal sebesar Max Magic pengguna, dari anggota party atau lawan yang dapat diserang di PvP. Cooldown 30 detik.","effect":11},{"id":4026,"identifier":"atone","name":"Atone","level":53,"mark":0,"requirements":["50 Biji Kenari","1 Pedang Besi","100 Gold"],"description":"Menghilangkan efek 'Scourge'.","effect":49},{"id":4027,"identifier":"remedy","name":"Remedy","level":55,"mark":0,"requirements":["60 Biji Kenari","20 Bulu Rubah","500 Gold"],"description":"Memulihkan 500 HP anggota party yang berada disekitarmu.","effect":66},{"id":4028,"identifier":"second_sight","name":"Second Sight","level":58,"mark":0,"requirements":["100 Biji Kenari","1 Mandau Besi","500 Gold"],"description":"Membuka mata batin. (Melihat hal yang biasanya tidak terlihat).","effect":88},{"id":4030,"identifier":"fortify","name":"Fortify","level":60,"mark":0,"requirements":["10 Ginseng Pegunungan","20 Bulu Rubah Cahaya","100 Gold"],"description":"Memulihkan 600 Hp semua anggota party yang berada disekitarmu.","effect":66},{"id":4029,"identifier":"retribution","name":"Retribution","level":60,"mark":0,"requirements":["1 Tongkat Sadis","1 Koin Keberuntungan","2.000 Gold"],"description":"Serangan energi kuat. Damage 1x dari MP.","effect":51},{"id":4031,"identifier":"inspire","name":"Inspire","level":65,"mark":0,"requirements":["70 Biji Kenari","5 Kulit Harimau Agung","500 Gold"],"description":"Mengorbankan Mp mu untuk orang lain.","effect":18},{"id":4045,"identifier":"scourge_poet","name":"Scourge","level":70,"mark":0,"requirements":["1.000 Gold","80 Biji Kenari","2 Batu Amber"],"description":"Mengurangi 50% Armor Target.).","effect":39},{"id":4035,"identifier":"earthquake","name":"Earthquake","level":74,"mark":0,"requirements":["80 Biji Kenari","5 Batu Amber","500 Gold"],"description":"Memanggil gempa ke suatu area.","effect":17},{"id":4034,"identifier":"thunder_touch","name":"Thunder Touch","level":74,"mark":0,"requirements":["80 Biji Kenari","2 Batu Amber","500 Gold"],"description":"Serangan petir jarak jauh, damage 5000.","effect":32},{"id":4037,"identifier":"heavens_kiss","name":"Heaven's Kiss","level":80,"mark":0,"requirements":["80 Biji Kenari","1 Amber Gelap","800 Gold"],"description":"Memulihkan 1000 HP seluruh anggota Party yang berada di sekitarmu.","effect":66},{"id":4038,"identifier":"harden_body","name":"Harden Body","level":85,"mark":0,"requirements":["100 Biji Kenari","20 Batu Amber","5.000 Gold"],"description":"Kebal terhadap semua jenis serangan selama 10 detik. Selalu berhasil, mengonsumsi 1.500 MP, dan memiliki cooldown 2 detik. Tidak dapat dipasang ulang selama efeknya masih aktif.","effect":50},{"id":4039,"identifier":"dispell","name":"Dispell","level":88,"mark":0,"requirements":["80 Biji Kenari","1 Otak Kematian","800 Gold"],"description":"Menghapus efek sihir pada target, termasuk Harden Body, Sleep, Doze, dan Deep Sleep.","effect":10},{"id":4040,"identifier":"flare","name":"Flare","level":90,"mark":0,"requirements":["5 Biji Emas","1 Tombak Titan","10.000 Gold"],"description":"Serangan lahar panas jarak jauh. Dapat dipantulkan oleh Reflect.","effect":54},{"id":4041,"identifier":"water_of_life","name":"Water of Life","level":95,"mark":0,"requirements":["1 Otak Kematian","100 Biji Kenari","1 Amber Gelap","5.000 Gold"],"description":"Memulihkan 5000 darah target.","effect":65},{"id":16,"identifier":"p_prince_charming","name":"Prince Charming","level":99,"mark":0,"requirements":["Pelatih atau quest sesuai jalur"],"description":"Berkomunikasi dengan orang lain dalam satu server.","effect":3},{"id":4043,"identifier":"resurrection","name":"Resurrection","level":99,"mark":0,"requirements":["200 Biji Kenari","2 Amber Kuning","5 Amber Gelap","1 Amber Putih","10.000 Gold"],"description":"Menghidupkan kembali orang yang telah mati.","effect":62}]},{"id":9,"name":"Druid","kind":"subpath","spells":[{"id":5400,"identifier":"natures_bloom","name":"Nature's Bloom","level":60,"mark":0,"requirements":["1 Mawar","1.000 Gold"],"description":"Menghentikan sementara pergerakan lawan disekitar.","effect":170},{"id":5401,"identifier":"nature_call","name":"Nature Call","level":63,"mark":0,"requirements":["1 Semangka","100 Daging Kelinci","1.000 Gold"],"description":"Memanggil kelinci.","effect":241},{"id":5404,"identifier":"druid_heavens_dew","name":"Heaven's Dew","level":99,"mark":0,"requirements":["1 Senjata Pesona","1 Selendang Sen","1 Pedang Api","10 Ginseng Pegunungan","10 Titik Bintang","50.000 Gold"],"description":"Menghidupan diri sendiri dengan sisa vita 100.","effect":109},{"id":5403,"identifier":"lightning_storm","name":"Lightning Storm","level":99,"mark":0,"requirements":["1 Otak Kematian","1 Tombak Titan","20.000 Gold"],"description":"Menghujani area disekitarmu dengan badai halilintar.","effect":30},{"id":5402,"identifier":"lightning_strike","name":"Lightning Strike","level":99,"mark":0,"requirements":["1 Otak Kematian","1 Tombak Titan","10.000 Gold"],"description":"Menyerang musuh dan sekitarnya dengan halilintar.","effect":30}]},{"id":14,"name":"Monk","kind":"subpath","spells":[{"id":5415,"identifier":"monk_bless_food","name":"Bless Food","level":60,"mark":0,"requirements":["10 Ginseng Pegunungan","10 Kulit Suci","500 Gold"],"description":"Meningkatkan regenerasi HP sebesar 5000/3 detik.","effect":211},{"id":5419,"identifier":"monk_bless_drink","name":"Bless Drink","level":62,"mark":0,"requirements":["10 Ginseng Pegunungan","10 Kulit Suci","500 Gold"],"description":"Meningkatkan regenerasi Magic sebesar 2500/3 detik.","effect":203},{"id":5405,"identifier":"awe","name":"Awe","level":80,"mark":0,"requirements":["1 Sayatan Dewa","10 Lipan Kering","10 Bangkai Lipan","15.000 Gold"],"description":"Membuat musuh di sekitar bingung.","effect":1},{"id":5406,"identifier":"summon_monkey","name":"Summon Monkey","level":86,"mark":0,"requirements":["10 Titik Bintang","10 Mawar","1 Azimat Mutiara","5.000 Gold"],"description":"Memanggil kelinci.","effect":241},{"id":5416,"identifier":"monk_heavens_dew","name":"Heaven's Dew","level":99,"mark":0,"requirements":["1 Senjata Pesona","1 Selendang Sen","1 Pedang Api","10 Ginseng Pegunungan","10 Titik Bintang","50.000 Gold"],"description":"Menghidupan diri sendiri dengan sisa vita 100.","effect":109}]},{"id":19,"name":"HyunMoo","kind":"subpath","spells":[{"id":5411,"identifier":"inspire_valor","name":"Inspire Valor","level":80,"mark":0,"requirements":["1 Azimat Mutiara","10 Amber Gelap","10 Batu Amber","2.500 Gold"],"description":"Memberikan Mana mu pada anggota player.","effect":18},{"id":5412,"identifier":"sacred_song","name":"Sacred  Song","level":83,"mark":0,"requirements":["10 Titik Bintang","2 Sayatan Dewa","1 Mandau Besi","2.000 Gold"],"description":"Menyanyikan lagu penghantar Armor dan Sanctuary 1 layar.","effect":110},{"id":5413,"identifier":"hyunmoo_revival","name":"Hyunmoo Revival","level":99,"mark":0,"requirements":["1 Kunci HyunMoo","1 Senjata Pesona","2 Cincin Suci","10 Biji Emas","50.000 Gold"],"description":"Memanggil kekuatan HyunMoo untuk mempulihkan HP dan MP atau menghidupkan roh yang telah mati.","effect":38}]},{"id":24,"name":"Muse","kind":"subpath","spells":[{"id":5407,"identifier":"sacred_verse","name":"Sacred Verse","level":60,"mark":0,"requirements":["1 Azimat Mutiara","1 Jus Lintah","1.000 Gold"],"description":"Meningkatkan defense anggota party yang ada di sekitar.","effect":243},{"id":5408,"identifier":"lesser_effect","name":"Lesser Effect","level":66,"mark":0,"requirements":["1 Spring Mantle","1 Summer Fabric","1 Autumn Mantle","1 Autumn Fabric","1.500 Gold"],"description":"Membuat targetmu bingung sejenak.","effect":144},{"id":5409,"identifier":"summon_fox","name":"Summon Fox","level":76,"mark":0,"requirements":["10 Bulu Rubah","10 Ekor Rubah","10 Batu Kecubung","1 Sayatan Dewa","3.000 Gold"],"description":"Memanggil rubah untuk membantu mu bertarung.","effect":121},{"id":5417,"identifier":"muse_heavens_dew","name":"Heaven's Dew","level":99,"mark":0,"requirements":["1 Senjata Pesona","1 Selendang Sen","1 Pedang Api","10 Ginseng Pegunungan","10 Titik Bintang","50.000 Gold"],"description":"Menghidupan diri sendiri dengan sisa vita 100.","effect":109}]}]}],"effects":{"1":"assets/spell-effects/effect-1.gif","2":"assets/spell-effects/effect-2.gif","3":"assets/spell-effects/effect-3.gif","4":"assets/spell-effects/effect-4.gif","5":"assets/spell-effects/effect-5.gif","6":"assets/spell-effects/effect-6.gif","7":"assets/spell-effects/effect-7.gif","8":"assets/spell-effects/effect-8.gif","9":"assets/spell-effects/effect-9.gif","10":"assets/spell-effects/effect-10.gif","11":"assets/spell-effects/effect-11.gif","13":"assets/spell-effects/effect-13.gif","14":"assets/spell-effects/effect-14.gif","15":"assets/spell-effects/effect-15.gif","16":"assets/spell-effects/effect-16.gif","17":"assets/spell-effects/effect-17.gif","18":"assets/spell-effects/effect-18.gif","21":"assets/spell-effects/effect-21.gif","22":"assets/spell-effects/effect-22.gif","25":"assets/spell-effects/effect-25.gif","26":"assets/spell-effects/effect-26.gif","30":"assets/spell-effects/effect-30.gif","32":"assets/spell-effects/effect-32.gif","33":"assets/spell-effects/effect-33.gif","34":"assets/spell-effects/effect-34.gif","35":"assets/spell-effects/effect-35.gif","36":"assets/spell-effects/effect-36.gif","38":"assets/spell-effects/effect-38.gif","39":"assets/spell-effects/effect-39.gif","44":"assets/spell-effects/effect-44.gif","49":"assets/spell-effects/effect-49.gif","50":"assets/spell-effects/effect-50.gif","51":"assets/spell-effects/effect-51.gif","54":"assets/spell-effects/effect-54.gif","56":"assets/spell-effects/effect-56.gif","58":"assets/spell-effects/effect-58.gif","59":"assets/spell-effects/effect-59.gif","61":"assets/spell-effects/effect-61.gif","62":"assets/spell-effects/effect-62.gif","65":"assets/spell-effects/effect-65.gif","66":"assets/spell-effects/effect-66.gif","69":"assets/spell-effects/effect-69.gif","70":"assets/spell-effects/effect-70.gif","71":"assets/spell-effects/effect-71.gif","72":"assets/spell-effects/effect-72.gif","74":"assets/spell-effects/effect-74.gif","88":"assets/spell-effects/effect-88.gif","91":"assets/spell-effects/effect-91.gif","103":"assets/spell-effects/effect-103.gif","105":"assets/spell-effects/effect-105.gif","109":"assets/spell-effects/effect-109.gif","110":"assets/spell-effects/effect-110.gif","112":"assets/spell-effects/effect-112.gif","116":"assets/spell-effects/effect-116.gif","117":"assets/spell-effects/effect-117.gif","121":"assets/spell-effects/effect-121.gif","129":"assets/spell-effects/effect-129.gif","130":"assets/spell-effects/effect-130.gif","144":"assets/spell-effects/effect-144.gif","149":"assets/spell-effects/effect-149.gif","170":"assets/spell-effects/effect-170.gif","171":"assets/spell-effects/effect-171.gif","173":"assets/spell-effects/effect-173.gif","191":"assets/spell-effects/effect-191.gif","200":"assets/spell-effects/effect-200.gif","203":"assets/spell-effects/effect-203.gif","208":"assets/spell-effects/effect-208.gif","211":"assets/spell-effects/effect-211.gif","212":"assets/spell-effects/effect-212.gif","221":"assets/spell-effects/effect-221.gif","228":"assets/spell-effects/effect-228.gif","241":"assets/spell-effects/effect-241.gif","243":"assets/spell-effects/effect-243.gif","45":"assets/spell-effects/effect-45.gif","23":"assets/spell-effects/effect-23.gif","40":"assets/spell-effects/effect-40.gif","27":"assets/spell-effects/effect-27.gif","46":"assets/spell-effects/effect-46.gif","24":"assets/spell-effects/effect-24.gif","41":"assets/spell-effects/effect-41.gif","28":"assets/spell-effects/effect-28.gif","47":"assets/spell-effects/effect-47.gif","42":"assets/spell-effects/effect-42.gif","29":"assets/spell-effects/effect-29.gif","48":"assets/spell-effects/effect-48.gif","43":"assets/spell-effects/effect-43.gif"}};

    // Map Database Data
    const mapsData = {
        kugnae: {
            name: "Kugnae City (Koguryo Capital)",
            desc: "Ibu kota legendaris dari Kerajaan Koguryo. Pusat kebudayaan dan rumah bagi istana raja, guild-guild besar, serta kuil pemujaan kuno. Kota pertahanan kokoh yang dikelilingi tebing pegunungan salju.",
            img: "assets/asset_map/kugnae.png",
            npcs: [
                "Istana Kugnae (Pusat Pemerintahan Raja)",
                "Kuil Chungryong (Subpath Mage / Chongun)",
                "Kuil Baekho (Rogue Guild Trainer)",
                "Pandai Besi (Smithy - Pembuatan Senjata Besi)",
                "Kedai Arak (Tavern - Pembelian Barang Pemula)"
            ]
        },
        buya: {
            name: "Buya City (Koguryo Southern Province)",
            desc: "Provinsi bagian selatan yang indah dan damai dengan kelopak bunga sakura yang berguguran di sepanjang jalan kota. Pusat perdagangan terbesar yang memiliki pasar terbuka aktif di luar kastil.",
            img: "assets/asset_map/buya_1.png",
            npcs: [
                "Gerbang Buya (Pos Penjagaan Militer Selatan)",
                "Pasar Terbuka Buya (Tempat Perdagangan Rakyat)",
                "Kuil Ju-Jak (Poet Guild Trainer)",
                "Kuil Hyun-Moo (Warrior Guild Trainer)",
                "Rumah Nenek Jamur (Apoteker Ramuan Tradisional)"
            ]
        }
    };

    const contentGrid = document.querySelector('.content-grid');
    const databasePanel = document.getElementById('database-panel');
    const mapsPanel = document.getElementById('maps-panel');
    const worldMapPanel = document.getElementById('world-map-panel');
    const rankingsPanel = document.getElementById('rankings-panel');
    const wikiPanel = document.getElementById('wiki-panel');
    const creationsPanel = document.getElementById('creations-panel');
    const downloadPanel = document.getElementById('download-panel');
    const mainPanelsToToggle = document.querySelectorAll('.main-content > .panel:not(#database-panel):not(#maps-panel):not(#world-map-panel):not(#rankings-panel):not(#wiki-panel):not(#creations-panel):not(#download-panel)');
    
    // Spell panel elements
    const spellTableBody = document.getElementById('spell-table-body');
    const classTabButtons = document.querySelectorAll('.class-tab-btn');
    const spellPathSelect = document.getElementById('spell-path-select');
    const spellSearchInput = document.getElementById('spell-search-input');
    const spellCount = document.getElementById('spell-count');
    const spellsBtn = document.querySelector('li[data-search="spells"] a');
    const closeDbBtn = document.getElementById('btn-close-db');

    // City Map panel elements
    const mapImg = document.getElementById('map-img');
    const mapName = document.getElementById('map-name');
    const mapDesc = document.getElementById('map-desc');
    const mapNpcsList = document.getElementById('map-npcs');
    const mapTabButtons = document.querySelectorAll('.map-tab-btn');
    const headerHomeBtn = document.getElementById('header-nav-home');
    const headerMapsBtn = document.getElementById('header-nav-maps');
    const closeMapsBtn = document.getElementById('btn-close-maps');

    // World Map panel elements (Sidebar)
    const sidebarWorldMapBtn = document.querySelector('li[data-search="maps"] a');
    const closeWorldMapBtn = document.getElementById('btn-close-world-map');

    // Wiki panel elements
    const leftNavWikiBtn = document.getElementById('left-nav-wiki');
    const btnCloseWiki = document.getElementById('btn-close-wiki');
    const wikiRegionSelect = document.getElementById('wiki-region-select');
    const wikiLocationSelect = document.getElementById('wiki-location-select');
    const wikiCoordsDisplay = document.getElementById('wiki-coords-display');
    const wikiTableBody = document.getElementById('wiki-table-body');

    // Creations panel elements
    const leftNavCreationsBtn = document.getElementById('left-nav-creations');
    const btnCloseCreations = document.getElementById('btn-close-creations');
    const creationsTableBody = document.getElementById('creations-table-body');
    const creationSearchInput = document.getElementById('creation-search');
    const creationTypeButtons = document.querySelectorAll('.creation-type-btn');
    let currentCreationType = 'all';

    // Rankings panel elements (Modal/Dynamic View)
    const rankPanelTableBody = document.getElementById('rank-panel-table-body');
    const rankTabButtons = document.querySelectorAll('.rank-tab-btn');
    const headerRankingsBtn = document.getElementById('header-nav-rankings');
    const headerDownloadBtn = document.getElementById('header-nav-download');
    const closeDownloadBtn = document.getElementById('btn-close-download');
    const closeRankingsBtn = document.getElementById('btn-close-rankings');
    const catTabButtons = document.querySelectorAll('.cat-tab-btn');
    const rankingClassTabs = document.getElementById('ranking-class-tabs');
    const rankingsPanelTitle = document.getElementById('rankings-panel-title');
    const rankPanelTableHeader = document.getElementById('rank-panel-table-header');
    let currentCategory = 'power'; // 'power' atau 'fortune'
    let currentClassKey = 'global';

    // Lightbox modal elements
    const lightboxModal = document.getElementById('lightbox-modal');
    const modalImg = document.getElementById('modal-img');
    const modalCaption = document.getElementById('modal-caption');
    const closeModalBtn = document.querySelector('.close-modal');

    let currentActiveJob = 'warrior';
    let currentActivePathId = 0;
    let currentActiveCity = 'kugnae';

    // RENDER SPELLS
    function escapeSpellText(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    }

    function spellClass(job) {
        return spellCatalog.classes.find(group => group.key === job) || spellCatalog.classes[0];
    }

    function rebuildSpellPaths(group, resetPath) {
        if (!spellPathSelect || !group) return null;
        const valid = group.paths.some(path => String(path.id) === String(currentActivePathId));
        if (resetPath || !valid) currentActivePathId = group.paths[0] ? group.paths[0].id : 0;
        spellPathSelect.innerHTML = group.paths.map(path => {
            const type = path.kind === 'base' ? 'Base Class' : 'Subpath';
            return `<option value="${path.id}">${type} • ${escapeSpellText(path.name)} (${path.spells.length} mantra)</option>`;
        }).join('');
        spellPathSelect.value = String(currentActivePathId);
        return group.paths.find(path => String(path.id) === String(currentActivePathId)) || group.paths[0];
    }

    function spellImage(spell, group) {
        const source = spellCatalog.effects[String(spell.effect || 0)];
        if (!source) return `<span class="spell-fallback" aria-hidden="true">${group.icon}</span>`;
        return `<img class="spell-effect" src="${source}" alt="Animasi ${escapeSpellText(spell.name)}" loading="lazy">`;
    }

    function renderSpells(job, resetPath = false) {
        if (!spellTableBody) return;
        const group = spellClass(job);
        const path = rebuildSpellPaths(group, resetPath);
        const query = (spellSearchInput ? spellSearchInput.value : '').trim().toLocaleLowerCase('id');
        const source = path ? path.spells : [];
        const spells = query ? source.filter(spell => [spell.name, spell.description].concat(spell.requirements || []).join(' ').toLocaleLowerCase('id').includes(query)) : source;
        if (spellCount) spellCount.textContent = `${path ? path.name : group.name} • ${spells.length} mantra`;
        spellTableBody.innerHTML = '';
        if (!spells.length) {
            spellTableBody.innerHTML = '<tr><td colspan="5" class="spell-empty">Tidak ada mantra yang cocok.</td></tr>';
            return;
        }
        spells.forEach(spell => {
            const row = document.createElement('tr');
            const requirements = (spell.requirements || []).map(req => `<li>${escapeSpellText(req)}</li>`).join('');
            const level = spell.level > 0 ? `Lv.${spell.level}` : 'Khusus';
            const mark = spell.mark > 0 ? `<span class="spell-mark-badge">Mark ${spell.mark}</span>` : '';
            row.innerHTML = `
                <td class="spell-icon-cell"><span class="spell-img">${spellImage(spell, group)}</span></td>
                <td class="spell-name-cell"><strong>${escapeSpellText(spell.name)}</strong><small>${path && path.kind === 'base' ? 'Base Class' : 'Subpath'} • ${escapeSpellText(path ? path.name : group.name)}</small></td>
                <td><span class="spell-level-badge">${level}</span>${mark}</td>
                <td><ul class="spell-req-list">${requirements || '<li>Tidak ada syarat khusus</li>'}</ul></td>
                <td class="spell-description-cell">${escapeSpellText(spell.description)}</td>
            `;
            spellTableBody.appendChild(row);
        });
    }

    // RENDER MAPS
    function renderMap(city) {
        if (!mapImg || !mapName || !mapDesc || !mapNpcsList) return;
        const mapData = mapsData[city];
        if (!mapData) return;

        mapImg.src = mapData.img;
        mapImg.alt = mapData.name;
        mapName.textContent = mapData.name;
        mapDesc.textContent = mapData.desc;

        mapNpcsList.innerHTML = '';
        mapData.npcs.forEach(npc => {
            const li = document.createElement('li');
            li.textContent = `📍 ${npc}`;
            mapNpcsList.appendChild(li);
        });
    }

    // TOGGLE PANELS UTILITY
    function setActiveNavLink(targetId) {
        const navLinks = document.querySelectorAll('.main-nav a');
        navLinks.forEach(link => {
            if (link.id === targetId) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    function showDatabaseView(targetPanel) {
        // Hide other main contents
        mainPanelsToToggle.forEach(panel => panel.style.display = 'none');
        
        // Hide other database panels
        if (databasePanel) databasePanel.style.display = 'none';
        if (mapsPanel) mapsPanel.style.display = 'none';
        if (worldMapPanel) worldMapPanel.style.display = 'none';
        if (rankingsPanel) rankingsPanel.style.display = 'none';
        if (wikiPanel) wikiPanel.style.display = 'none';
        if (creationsPanel) creationsPanel.style.display = 'none';
        if (downloadPanel) downloadPanel.style.display = 'none';

        // Expand content columns (Hide right sidebar)
        if (contentGrid) contentGrid.classList.add('db-active');

        // Show target panel
        if (targetPanel) targetPanel.style.display = 'block';
    }

    function hideDatabaseView() {
        // Hide database panels
        if (databasePanel) databasePanel.style.display = 'none';
        if (mapsPanel) mapsPanel.style.display = 'none';
        if (worldMapPanel) worldMapPanel.style.display = 'none';
        if (rankingsPanel) rankingsPanel.style.display = 'none';
        if (wikiPanel) wikiPanel.style.display = 'none';
        if (creationsPanel) creationsPanel.style.display = 'none';
        if (downloadPanel) downloadPanel.style.display = 'none';

        // Restore right sidebar
        if (contentGrid) contentGrid.classList.remove('db-active');

        // Restore original panels
        mainPanelsToToggle.forEach(panel => {
            panel.style.display = 'block';
        });

        // Set active nav link back to HOME
        setActiveNavLink('header-nav-home');
    }

    // Mark today's schedule using WIB, independent of the visitor's timezone.
    const minigameRows = document.querySelectorAll('#jadwal-minigame [data-minigame-day]');
    function markMinigameToday() {
        const today = new Date(Date.now() + 7 * 3600000).getUTCDay() || 7;
        for (const row of minigameRows) {
            const active = Number(row.dataset.minigameDay) === today;
            row.classList.toggle('is-today', active);
            if (active) {
                row.setAttribute('aria-current', 'date');
                const info = document.querySelector('[data-minigame-today-info]');
                if (info) {
                    info.querySelector('[data-minigame-today-label]').textContent = 'Hari ini: ' + row.querySelector('th').textContent;
                    const icon = row.querySelector('.minigame-icon').textContent;
                    const name = row.querySelector('td>span:last-child').textContent;
                    info.querySelector('[data-minigame-today-name]').textContent = icon + ' ' + name;
                    info.hidden = false;
                }
            } else {
                row.removeAttribute('aria-current');
            }
        }
    }
    if (minigameRows.length) {
        markMinigameToday();
        setInterval(markMinigameToday, 60000);
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) markMinigameToday();
        });
    }

    // SPELLS ACTIONS
    if (spellsBtn) {
        spellsBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showDatabaseView(databasePanel);
            renderSpells(currentActiveJob);
        });
    }

    if (closeDbBtn) {
        closeDbBtn.addEventListener('click', () => {
            hideDatabaseView();
        });
    }

    classTabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            classTabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentActiveJob = btn.getAttribute('data-class');
            if (spellSearchInput) spellSearchInput.value = '';
            renderSpells(currentActiveJob, true);
        });
    });

    if (spellPathSelect) {
        spellPathSelect.addEventListener('change', () => {
            currentActivePathId = Number(spellPathSelect.value);
            renderSpells(currentActiveJob);
        });
    }

    if (spellSearchInput) {
        spellSearchInput.addEventListener('input', () => renderSpells(currentActiveJob));
    }

    // HEADER HOME ACTION
    if (headerHomeBtn) {
        headerHomeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            hideDatabaseView();
        });
    }


    // DOWNLOAD PC / ANDROID ACTIONS
    if (headerDownloadBtn && headerDownloadBtn.getAttribute('href') === '#') {
        headerDownloadBtn.addEventListener('click', (e) => {
            e.preventDefault();
            setActiveNavLink('header-nav-download');
            showDatabaseView(downloadPanel);
        });
    }
    if (closeDownloadBtn) closeDownloadBtn.addEventListener('click', hideDatabaseView);

    // CITY MAPS ACTIONS (Header Maps Button)
    if (headerMapsBtn) {
        headerMapsBtn.addEventListener('click', (e) => {
            e.preventDefault();
            setActiveNavLink('header-nav-maps');
            showDatabaseView(mapsPanel);
            renderMap(currentActiveCity);
        });
    }

    if (closeMapsBtn) {
        closeMapsBtn.addEventListener('click', () => {
            hideDatabaseView();
        });
    }

    mapTabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            mapTabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentActiveCity = btn.getAttribute('data-city');
            renderMap(currentActiveCity);
        });
    });

    // SINGLE WORLD MAP ACTIONS (Sidebar World Map Link)
    if (sidebarWorldMapBtn) {
        sidebarWorldMapBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showDatabaseView(worldMapPanel);
        });
    }

    if (closeWorldMapBtn) {
        closeWorldMapBtn.addEventListener('click', () => {
            hideDatabaseView();
        });
    }


    // Carousel screenshot: satu gambar per halaman, tombol arah, swipe, dan keyboard.
    const homeGalleryViewport = document.getElementById('home-gallery-viewport');
    const homeGallerySlides = homeGalleryViewport ? Array.from(homeGalleryViewport.querySelectorAll('.home-gallery-slide')) : [];
    const homeGalleryPrev = document.querySelector('.home-gallery-prev');
    const homeGalleryNext = document.querySelector('.home-gallery-next');
    const homeGalleryCurrent = document.getElementById('home-gallery-current');
    const homeGalleryTotal = document.getElementById('home-gallery-total');
    let homeGalleryIndex = 0;
    let homeGalleryFrame = 0;

    function setHomeGalleryCounter(index) {
        homeGalleryIndex = Math.max(0, Math.min(index, homeGallerySlides.length - 1));
        if (homeGalleryCurrent) homeGalleryCurrent.textContent = String(homeGalleryIndex + 1);
        if (homeGalleryTotal) homeGalleryTotal.textContent = String(homeGallerySlides.length);
    }

    function showHomeGallery(index, behavior = 'smooth') {
        if (!homeGalleryViewport || homeGallerySlides.length === 0) return;
        const wrapped = (index + homeGallerySlides.length) % homeGallerySlides.length;
        setHomeGalleryCounter(wrapped);
        homeGalleryViewport.scrollTo({ left: wrapped * homeGalleryViewport.clientWidth, behavior });
    }

    if (homeGalleryViewport && homeGallerySlides.length > 0) {
        setHomeGalleryCounter(0);
        if (homeGalleryPrev) homeGalleryPrev.addEventListener('click', () => showHomeGallery(homeGalleryIndex - 1));
        if (homeGalleryNext) homeGalleryNext.addEventListener('click', () => showHomeGallery(homeGalleryIndex + 1));
        homeGalleryViewport.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowLeft') { event.preventDefault(); showHomeGallery(homeGalleryIndex - 1); }
            if (event.key === 'ArrowRight') { event.preventDefault(); showHomeGallery(homeGalleryIndex + 1); }
        });
        homeGalleryViewport.addEventListener('scroll', () => {
            if (homeGalleryFrame) cancelAnimationFrame(homeGalleryFrame);
            homeGalleryFrame = requestAnimationFrame(() => {
                const width = homeGalleryViewport.clientWidth || 1;
                setHomeGalleryCounter(Math.round(homeGalleryViewport.scrollLeft / width));
            });
        }, { passive: true });
        window.addEventListener('resize', () => showHomeGallery(homeGalleryIndex, 'auto'));
    }
    // LIGHTBOX MODAL ZOOM ACTIONS
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const screenshots = [
        "assets/di-layar-anda.png?v=20261019_1",
        "assets/screenshoot/769309583_122144130453020310_2347257403018467149_n.jpg?v=20261019_1",
        "assets/screenshoot/768555398_122144130147020310_5435645487455326310_n.jpg?v=20261019_1",
        "assets/screenshoot/767585927_122143705863020310_8092633443527821440_n.jpg?v=20261019_1",
        "assets/screenshoot/764953921_122144130573020310_2218993771553205255_n.jpg?v=20261019_1",
        "assets/screenshoot/762974626_122143705833020310_8223454841894620611_n.jpg?v=20261019_1",
        "assets/screenshoot/715420366_122136682827020310_8520947723793910572_n.jpg?v=20261019_1",
        "assets/screenshoot/715255757_122136785907020310_3578105503434010689_n.jpg?v=20261019_1",
        "assets/screenshoot/714931307_122136731757020310_1950068581353817705_n.jpg?v=20261019_1",
        "assets/screenshoot/711802674_122136730971020310_7271700341087766511_n.jpg?v=20261019_1",
        "assets/screenshoot/706003991_122135922657020310_6901972889251404237_n.jpg?v=20261019_1",
        "assets/screenshoot/703559244_122135083089020310_390846986661590844_n.jpg?v=20261019_1",
        "assets/screenshoot/672679717_122131517607020310_7548836379036396466_n.jpg?v=20261019_1",
        "assets/screenshoot/669810796_122130699321020310_3337295494462295126_n.jpg?v=20261019_1",
        "assets/screenshoot/669077976_122130487329020310_4808118437776046221_n.jpg?v=20261019_1",
        "assets/screenshoot/669072804_122130487323020310_7233572424257605262_n.jpg?v=20261019_1",
        "assets/screenshoot/666050628_122130487197020310_8122874256318887889_n.jpg?v=20261019_1",
        "assets/screenshoot/662491646_122129647077020310_1020891759263745006_n.jpg?v=20261019_1",
        "assets/screenshoot/662069017_122129703759020310_4732753043899303284_n.jpg?v=20261019_1",
        "assets/screenshoot/660285807_122129646945020310_6807229786794411117_n.jpg?v=20261019_1",
        "assets/screenshoot/658914087_122129646981020310_3936777585084098198_n.jpg?v=20261019_1",
        "assets/screenshoot/658853075_122129646939020310_8497380116839125278_n.jpg?v=20261019_1",
        "assets/screenshoot/655634292_122128455195020310_8717551309402391153_n.jpg?v=20261019_1",
        "assets/screenshoot/654583657_122128455279020310_7292900573160116915_n.jpg?v=20261019_1",
        "assets/screenshoot/654441021_122128455201020310_3214202011704169091_n.jpg?v=20261019_1",
        "assets/screenshoot/654265840_122128455177020310_2503114127706165987_n.jpg?v=20261019_1",
        "assets/screenshoot/653875491_122128350039020310_8169734326135479560_n.jpg?v=20261019_1",
        "assets/screenshoot/647542749_122126782281020310_6787025268976395193_n.jpg?v=20261019_1",
        "assets/screenshoot/639694795_122125264413020310_2885142120150233395_n.jpg?v=20261019_1",
        "assets/screenshoot/634001010_122124659259020310_8466907867584788557_n.jpeg?v=20261019_1",
        "assets/screenshoot/633890644_122124659295020310_2365842691194899843_n.jpeg?v=20261019_1"
    ];
    let currentSsIndex = 0;
    let isGalleryMode = false;

    document.addEventListener('click', (e) => {
        let targetImg = null;
        if (e.target.classList.contains('lightbox-trigger')) {
            targetImg = e.target.tagName === 'IMG' ? e.target : e.target.querySelector('img');
        } else if (e.target.closest('.lightbox-trigger')) {
            targetImg = e.target.closest('.lightbox-trigger').querySelector('img');
        }

        if (targetImg) {
            if (!lightboxModal || !modalImg || !modalCaption) return;
            lightboxModal.style.display = 'block';
            modalImg.src = targetImg.src;

            // Check if it's the screenshots gallery
            if (targetImg.classList.contains('home-screen-image') || targetImg.classList.contains('home-gallery-image')) {
                isGalleryMode = true;
                if (prevBtn) prevBtn.style.display = 'flex';
                if (nextBtn) nextBtn.style.display = 'flex';
                
                const relativeSrc = targetImg.getAttribute('src');
                const idx = screenshots.indexOf(relativeSrc);
                currentSsIndex = idx >= 0 ? idx : 0;
                modalCaption.textContent = `SCREENSHOT ${currentSsIndex + 1} OF ${screenshots.length}`;
            } else {
                isGalleryMode = false;
                if (prevBtn) prevBtn.style.display = 'none';
                if (nextBtn) nextBtn.style.display = 'none';
                modalCaption.textContent = targetImg.alt || "PETA DETAIL";
            }
        }
    });

    if (prevBtn) {
        prevBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!isGalleryMode) return;
            currentSsIndex = (currentSsIndex - 1 + screenshots.length) % screenshots.length;
            modalImg.src = screenshots[currentSsIndex];
            modalCaption.textContent = `SCREENSHOT ${currentSsIndex + 1} OF ${screenshots.length}`;
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!isGalleryMode) return;
            currentSsIndex = (currentSsIndex + 1) % screenshots.length;
            modalImg.src = screenshots[currentSsIndex];
            modalCaption.textContent = `SCREENSHOT ${currentSsIndex + 1} OF ${screenshots.length}`;
        });
    }

    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', () => {
            if (lightboxModal) lightboxModal.style.display = 'none';
        });
    }

    if (lightboxModal) {
        lightboxModal.addEventListener('click', (e) => {
            if (e.target === lightboxModal) {
                lightboxModal.style.display = 'none';
            }
        });
    }

    // ==========================================================================
    // 5. DYNAMIC RANKINGS PANEL RENDER LOGIC
    // ==========================================================================
    function renderRankingsPanel(classKey) {
        if (!rankPanelTableBody) return;
        rankPanelTableBody.innerHTML = '';

        if (!cachedStatusData) {
            rankPanelTableBody.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 20px 0; color: #666; font-style: italic;">Mengambil data peringkat dari server...</td></tr>`;
            fetch('status.json', { cache: 'no-store' })
                .then(r => r.json())
                .then(data => {
                    cachedStatusData = data;
                    renderRankingsPanel(classKey);
                })
                .catch(err => {
                    rankPanelTableBody.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 20px 0; color: #8c1a1a; font-style: italic;">Gagal mengambil data peringkat.</td></tr>`;
                });
            return;
        }

        let list = [];
        let isFortune = (currentCategory === 'fortune');
        const orderNote = document.getElementById('power-rank-order');
        if (orderNote) orderNote.hidden = isFortune;

        if (isFortune) {
            list = (cachedStatusData.fortune || []).slice(0, 10);
        } else {
            // Map class key to json key
            let jsonKey = 'rankings';
            if (classKey === 'warrior') jsonKey = 'ranks_warrior';
            else if (classKey === 'rogue') jsonKey = 'ranks_rogue';
            else if (classKey === 'mage') jsonKey = 'ranks_mage';
            else if (classKey === 'poet') jsonKey = 'ranks_poet';
            list = sortPowerRanks(cachedStatusData[jsonKey] || []);
        }

        if (list.length === 0) {
            rankPanelTableBody.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 20px 0; color: #666; font-style: italic;">Belum ada karakter yang tercatat di kategori ini.</td></tr>`;
            return;
        }

        let html = '';
        list.forEach((item, index) => {
            const rankNum = index + 1;
            let rankBadge = '';
            if (rankNum === 1) rankBadge = '🥇';
            else if (rankNum === 2) rankBadge = '🥈';
            else if (rankNum === 3) rankBadge = '🥉';
            else {
                rankBadge = `<span style="display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; background: linear-gradient(to bottom, #4a301a, #2b1a0e); color: var(--color-gold-light); border-radius: 50%; border: 1px solid var(--color-gold-dark); font-size: 11px; font-weight: 800; box-shadow: 0 1px 3px rgba(0,0,0,0.5); text-shadow: 1px 1px 0px #000;">${rankNum}</span>`;
            }

            let displayValue = '';
            if (isFortune) {
                const rawGold = Number(item.gold);
                if (rawGold >= 1000000) {
                    displayValue = (rawGold / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
                } else if (rawGold >= 1000) {
                    displayValue = (rawGold / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
                } else {
                    displayValue = rawGold.toString();
                }
                displayValue += ' Gold';
            } else {
                const rawPower = Number(item.power);
                if (rawPower >= 1000000) {
                    displayValue = (rawPower / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
                } else if (rawPower >= 1000) {
                    displayValue = (rawPower / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
                } else {
                    displayValue = rawPower.toString();
                }
            }

            // Tampilkan info path jika bukan kategori Fortune
            const classDesc = isFortune ? '' : getPlayerClassDescription(item);
            const classHtml = classDesc ? `<div style="font-size: 11px; font-weight: normal; color: #4c321d; text-transform: none; margin-top: 2px;">${classDesc}</div>` : '';
            const bornHtml = item.born ? `<div style="font-size: 10px; font-weight: normal; color: #5a4025; font-style: italic; text-transform: none; margin-top: 1px;">${item.born}</div>` : '';

            const valueColor = isFortune ? '#b58900' : '#8c1a1a';

            html += `
                <tr style="border-bottom: 1px solid rgba(140, 107, 47, 0.15);">
                    <td style="text-align: center; padding: 10px 8px; font-weight: 800; font-size: 14px;">${rankBadge}</td>
                    <td style="padding: 10px 8px; color: #1a0b01; font-weight: bold; text-transform: capitalize;">
                        ${item.name}
                        ${classHtml}
                        ${bornHtml}
                    </td>
                    <td style="text-align: center; padding: 10px 8px; color: #4a2f0f;">${isFortune ? `Level ${item.level}` : `Mark ${Number(item.mark) || 0} · Lv.${item.level}`}</td>
                    <td style="text-align: center; padding: 10px 8px; color: ${valueColor}; font-weight: bold;">${displayValue}</td>
                </tr>
            `;
        });
        rankPanelTableBody.innerHTML = html;
    }

    // Bind tab clicks inside the rankings panel (Job/Class tabs)
    rankTabButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            rankTabButtons.forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            currentClassKey = e.currentTarget.getAttribute('data-rankclass');
            renderRankingsPanel(currentClassKey);
        });
    });

    // Bind category tab clicks (Power / Fortune)
    catTabButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            catTabButtons.forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            const category = e.currentTarget.getAttribute('data-category');
            currentCategory = category;

            if (category === 'fortune') {
                if (rankingClassTabs) rankingClassTabs.style.display = 'none';
                if (rankingsPanelTitle) rankingsPanelTitle.textContent = 'HALL OF FORTUNE - TOP 10 KEKAYAAN PEMAIN';
                if (rankPanelTableHeader) {
                    rankPanelTableHeader.innerHTML = `
                        <th style="width: 70px; text-align: center;">Rank</th>
                        <th style="text-align: left;">Nama Karakter</th>
                        <th style="width: 100px; text-align: center;">Level</th>
                        <th style="width: 150px; text-align: center;">Total Kekayaan</th>
                    `;
                }
                renderRankingsPanel('fortune');
            } else {
                if (rankingClassTabs) rankingClassTabs.style.display = 'flex';
                if (rankingsPanelTitle) rankingsPanelTitle.textContent = 'HALL OF POWER - TOP 10 PERINGKAT PEMAIN';
                if (rankPanelTableHeader) {
                    rankPanelTableHeader.innerHTML = `
                        <th style="width: 70px; text-align: center;">Rank</th>
                        <th style="text-align: left;">Nama Karakter</th>
                        <th style="width: 100px; text-align: center;">Mark / Level</th>
                        <th style="width: 150px; text-align: center;">Power (Hp + Mp*2)</th>
                    `;
                }
                renderRankingsPanel(currentClassKey);
            }
        });
    });

    // Bind opening and closing actions
    if (headerRankingsBtn) {
        headerRankingsBtn.addEventListener('click', (e) => {
            e.preventDefault();
            setActiveNavLink('header-nav-rankings');
            // Buka view database dan arahkan ke panel peringkat
            showDatabaseView(rankingsPanel);
            
            // Set default category to Power
            catTabButtons.forEach(b => b.classList.remove('active'));
            const powerCatBtn = document.querySelector('.cat-tab-btn[data-category="power"]');
            if (powerCatBtn) powerCatBtn.classList.add('active');
            currentCategory = 'power';

            // Show class tabs and set default class tab active
            if (rankingClassTabs) rankingClassTabs.style.display = 'flex';
            if (rankingsPanelTitle) rankingsPanelTitle.textContent = 'HALL OF POWER - TOP 10 PERINGKAT PEMAIN';
            if (rankPanelTableHeader) {
                rankPanelTableHeader.innerHTML = `
                    <th style="width: 70px; text-align: center;">Rank</th>
                    <th style="text-align: left;">Nama Karakter</th>
                    <th style="width: 100px; text-align: center;">Mark / Level</th>
                    <th style="width: 150px; text-align: center;">Power (Hp + Mp*2)</th>
                `;
            }

            rankTabButtons.forEach(b => b.classList.remove('active'));
            const globalTab = document.querySelector('.rank-tab-btn[data-rankclass="global"]');
            if (globalTab) globalTab.classList.add('active');
            currentClassKey = 'global';
            
            renderRankingsPanel('global');
        });
    }

    if (closeRankingsBtn) {
        closeRankingsBtn.addEventListener('click', (e) => {
            e.preventDefault();
            hideDatabaseView();
        });
    }

    // ==========================================================================
    // 6. WIKI NEXIA (DROP MONSTER & LOKASI)
    // ==========================================================================
    function translateItemName(itemKey) {
        if (!itemKey) return '';
        const keyLower = itemKey.toLowerCase().trim();
        if (itemsDb && itemsDb[keyLower]) {
            return itemsDb[keyLower].name || formatWikiItemName(itemKey);
        }
        return formatWikiItemName(itemKey);
    }

    function formatWikiItemName(name) {
        if (!name) return '';
        return name.split('_')
                   .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                   .join(' ');
    }

    function getWikiMobName(mobKey) {
        if (!mobKey) return '';
        const mobData = mobsDb[mobKey.toLowerCase().trim()];
        return (mobData && mobData.name) ? mobData.name : formatWikiItemName(mobKey);
    }

    // Helper khusus palet warna monster (menggunakan netralisasi grayscale agar warna palet game 100% akurat tanpa bentrok dengan warna asli GIF)
    function getMobColorFilter(mobColor) {
        if (!mobColor || mobColor <= 0) return '';
        const mobColorFilters = {
            1: 'grayscale(100%) brightness(0.85) sepia(1) saturate(12) hue-rotate(345deg)', // Merah Terang (Red/Fire)
            2: 'grayscale(100%) brightness(0.9) sepia(1) saturate(8) hue-rotate(185deg)',   // Biru Petir (Electric Blue)
            3: 'grayscale(100%) brightness(1.7) contrast(1.1)',                            // Putih Murni (Pure White)
            4: 'grayscale(100%) brightness(0.4) contrast(1.6)',                            // Hitam / Gelap (Dark/Black)
            5: 'grayscale(100%) brightness(1.1) sepia(1) saturate(8) hue-rotate(15deg)',   // Emas / Matahari (Gold/Sun)
            6: 'grayscale(100%) brightness(0.9) sepia(1) saturate(8) hue-rotate(85deg)',   // Hijau (Green)
            7: 'grayscale(100%) brightness(0.85) sepia(1) saturate(7) hue-rotate(110deg)', // Hijau Tua
            8: 'grayscale(100%) brightness(0.7) sepia(1) saturate(4) hue-rotate(10deg)',   // Cokelat Lumpur (Brown/Mud)
            9: 'grayscale(100%) brightness(1.1) sepia(1) saturate(5) hue-rotate(160deg)',  // Cyan Terang
            10: 'grayscale(100%) brightness(0.7) sepia(1) saturate(6) hue-rotate(340deg)', // Merah Cokelat / Sengit
            11: 'grayscale(100%) brightness(0.55) sepia(1) saturate(12) hue-rotate(335deg)', // Merah Darah Gelap (Blood Red)
            12: 'grayscale(100%) brightness(0.95) sepia(1) saturate(10) hue-rotate(355deg)', // Lava Oranye Kemerahan
            13: 'grayscale(100%) brightness(1.0) sepia(1) saturate(4) hue-rotate(170deg)',
            14: 'grayscale(100%) brightness(0.6) sepia(1) saturate(6) hue-rotate(190deg)', // Biru Gelap
            15: 'grayscale(100%) brightness(0.75) sepia(1) saturate(8) hue-rotate(245deg)', // Ungu Sihir (Purple/Magic)
            16: 'grayscale(100%) brightness(1.2) sepia(1) saturate(3) hue-rotate(160deg)',
            17: 'grayscale(100%) brightness(0.85) sepia(1) saturate(8) hue-rotate(340deg)',
            18: 'grayscale(100%) brightness(0.85) sepia(1) saturate(8) hue-rotate(350deg)',
            19: 'grayscale(100%) brightness(1.0) sepia(1) saturate(6) hue-rotate(350deg)',
            20: 'grayscale(100%) brightness(1.1) sepia(1) saturate(8) hue-rotate(295deg)',  // Merah Muda / Pink
            21: 'grayscale(100%) brightness(0.95) sepia(1) saturate(5) hue-rotate(220deg)',
            22: 'grayscale(100%) brightness(0.8) sepia(1) saturate(6) hue-rotate(250deg)',
            23: 'grayscale(100%) brightness(1.3)',
            24: 'grayscale(100%) brightness(0.3) contrast(1.8)',
            25: 'grayscale(100%) brightness(0.6) sepia(1) saturate(6) hue-rotate(310deg)',
            26: 'grayscale(100%) brightness(1.0) sepia(1) saturate(7) hue-rotate(340deg)',
            27: 'grayscale(100%) brightness(1.0) sepia(1) saturate(6) hue-rotate(120deg)',
            28: 'grayscale(100%) brightness(0.6) sepia(1) saturate(5) hue-rotate(80deg)',
            29: 'grayscale(100%) brightness(0.4) sepia(1) saturate(4) hue-rotate(330deg)',
            30: 'grayscale(100%) brightness(1.0) sepia(0.8) saturate(4) hue-rotate(350deg)',
            31: 'grayscale(100%) brightness(1.8) contrast(1.1)',
            32: 'grayscale(100%) brightness(1.1) sepia(1) saturate(7) hue-rotate(25deg)'
        };
        const filterVal = mobColorFilters[mobColor] || `grayscale(100%) sepia(1) saturate(6) hue-rotate(${(mobColor * 30) % 360}deg)`;
        return `filter: ${filterVal}; -webkit-filter: ${filterVal};`;
    }

    // Helper untuk menampilkan sprite monster transparan murni berdasarkan ID Angka (MobLook & MobLookColor) resmi TKViewer & Game
    function getWikiMobMetaHtml(mobKey) {
        const mobData = mobsDb[(mobKey || '').toLowerCase().trim()] || {};
        const chips = [];
        const level = Number(mobData.level);
        if (Number.isFinite(level) && level > 0) chips.push(`<span class="wiki-mob-level">Lv.${level}</span>`);
        if (Number(mobData.boss) > 0) chips.push('<span class="wiki-mob-boss">BOSS</span>');
        return chips.join('');
    }

    function fitWikiDropIcon(image) {
        if (!image || !image.naturalWidth || !image.naturalHeight) return;
        image.classList.remove('wiki-icon-tall', 'wiki-icon-wide', 'wiki-icon-regular');
        const ratio = image.naturalWidth / image.naturalHeight;
        image.classList.add(ratio < 0.42 ? 'wiki-icon-tall' : (ratio > 2.4 ? 'wiki-icon-wide' : 'wiki-icon-regular'));
    }

    function fitWikiDropIcons(root) {
        if (!root) return;
        root.querySelectorAll('.wiki-drop-icon').forEach(image => {
            if (image.complete && image.naturalWidth) fitWikiDropIcon(image);
            else image.addEventListener('load', () => fitWikiDropIcon(image), { once: true });
        });
    }

    function getMobImageHtml(mobKey, formattedMobName) {
        if (!mobKey) return '';
        const cleanKey = mobKey.toLowerCase().trim();
        const mobData = mobsDb[cleanKey] || {};
        let mobLook = mobData.look;
        let mobColor = (mobData.color !== undefined) ? mobData.color : 0;
        
        // Jika mobKey sendiri sudah berupa angka ID (misal '183' atau '183_20')
        if ((mobLook === undefined || mobLook === null) && /^\d+(_\d+)?$/.test(cleanKey)) {
            const parts = cleanKey.split('_');
            mobLook = parseInt(parts[0], 10);
            if (parts.length > 1) mobColor = parseInt(parts[1], 10);
        }

        // Prioritas pemanggilan: [mobLook]_[mobColor].png -> [cleanKey].png -> [mobLook].png
        const src1 = (mobLook !== undefined && mobLook !== null && mobColor > 0) ? `assets/mobs/${mobLook}_${mobColor}.png` : (mobLook !== undefined && mobLook !== null ? `assets/mobs/${mobLook}.png` : `assets/mobs/${cleanKey}.png`);
        const src2 = `assets/mobs/${cleanKey}.png`;
        const src3 = (mobLook !== undefined && mobLook !== null) ? `assets/mobs/${mobLook}.png` : '';

        return `<span class="mob-sprite-box"><img src="${src1}" alt="${formattedMobName}" onerror="if(this.src.indexOf('${src2}')===-1){this.src='${src2}';}else if('${src3}' && this.src.indexOf('${src3}')===-1){this.src='${src3}';}else{this.parentElement.style.display='none';}" class="wiki-mob-sprite"></span>`;
    }

    function renderWikiLocation(locationName) {
        if (!wikiTableBody || !wikiCoordsDisplay) return;
        wikiTableBody.innerHTML = '';

        const locationData = wikiData[locationName];
        if (!locationData) return;

        // Tampilkan koordinat jika ada
        if (locationData.coords && locationData.coords.x !== undefined) {
            wikiCoordsDisplay.innerHTML = `📍 Koordinat Masuk Goa: <span style="color:#8c1a1a; font-weight:800;">X ${locationData.coords.x} , Y ${locationData.coords.y}</span>`;
        } else {
            wikiCoordsDisplay.innerHTML = `📍 Wilayah / Peta Utama Kerajaan`;
        }

        const mobs = locationData.mobs || {};
        const mobKeys = Object.keys(mobs);

        if (mobKeys.length === 0) {
            wikiTableBody.innerHTML = `<tr><td colspan="2" style="text-align: center; padding: 20px 0; color: #666; font-style: italic;">Tidak ada data monster di lokasi ini.</td></tr>`;
            return;
        }

        let html = '';
        mobKeys.forEach(mobKey => {
            const formattedMobName = getWikiMobName(mobKey);
            const mobMetaHtml = getWikiMobMetaHtml(mobKey);
            const dropList = mobs[mobKey] || [];
            const mobImgHtml = getMobImageHtml(mobKey, formattedMobName);
            
            let dropsHtml = '';
            if (dropList.length === 0) {
                dropsHtml = '<span style="color:#857568; font-style:italic; font-size:12px;">Tidak menjatuhkan item</span>';
            } else {
                dropsHtml = dropList.map(itemKey => {
                    const cleanName = translateItemName(itemKey);
                    const itemData = itemsDb[itemKey.toLowerCase().trim()];
                    const iconId = itemData && itemData.icon !== undefined ? Number(itemData.icon) : null;
                    const iconColor = itemData && itemData.color ? itemData.color : 0;
                    
                    const filterStyle = getIconFilter(iconColor);
                    const imgHtml = Number.isInteger(iconId) && iconId >= 0
                        ? `<span class="wiki-drop-icon-box"><img src="assets/all_item_aset/${iconId}.png" alt="${cleanName}" class="wiki-drop-icon" onload="fitWikiDropIcon(this)" style="${filterStyle}"></span>`
                        : '';
                    
                    return `<span class="wiki-drop-badge" style="display:inline-flex; align-items:center; background-color:#ffffff; border:1px solid #d1b3ff; color:#5700b3; padding:2px 8px; border-radius:4px; font-size:12px; margin:2px; font-family:\'Montserrat\', sans-serif;">${imgHtml}<span style="vertical-align:middle;">${cleanName}</span></span>`;
                }).join(' ');
            }

            html += `
                <tr style="border-bottom: 1px solid rgba(140, 107, 47, 0.15);">
                    <td style="padding: 10px 10px; color: #8c1a1a; font-weight: 800; text-transform: capitalize; font-size:14px; vertical-align: middle;">
                        <div style="display: flex; align-items: center;">
                            ${mobImgHtml}
                            <span class="wiki-mob-copy"><strong class="wiki-mob-name">${formattedMobName}</strong><span class="wiki-mob-meta">${mobMetaHtml}</span></span>
                        </div>
                    </td>
                    <td style="padding: 10px 10px; text-align: left; vertical-align: middle;">${dropsHtml}</td>
                </tr>
            `;
        });
        wikiTableBody.innerHTML = html;
        fitWikiDropIcons(wikiTableBody);
    }

    // Filter dan isi opsi lokasi wiki berdasarkan pilihan wilayah
    function filterWikiLocations(regionKey) {
        if (!wikiLocationSelect || typeof wikiData === 'undefined') return;
        wikiLocationSelect.innerHTML = '';

        const keys = Object.keys(wikiData);
        let filteredKeys = [];

        keys.forEach(key => {
            const lowerKey = key.toLowerCase();
            let matchedRegion = 'lainnya';

            if (lowerKey.includes('buya')) {
                matchedRegion = 'buya';
            } else if (lowerKey.includes('kugnae') || lowerKey.includes('kuburan')) {
                matchedRegion = 'kugnae';
            } else if (lowerKey.includes('belantara')) {
                matchedRegion = 'belantara';
            } else if (lowerKey.includes('mistik nexia ii')) {
                matchedRegion = 'mistik2';
            } else if (lowerKey.includes('pk')) {
                matchedRegion = 'pk';
            } else if (lowerKey.includes('mistik nexia')) {
                matchedRegion = 'mistik';
            } else if (lowerKey.includes('jepang')) {
                matchedRegion = 'jepang';
            } else if (lowerKey.includes('kutub') || lowerKey.includes('artic')) {
                matchedRegion = 'kutub';
            } else if (lowerKey.includes('padang')) {
                matchedRegion = 'padang';
            }

            if (matchedRegion === regionKey) {
                filteredKeys.push(key);
            }
        });

        filteredKeys.sort().forEach(loc => {
            const opt = document.createElement('option');
            opt.value = loc;
            opt.textContent = loc;
            wikiLocationSelect.appendChild(opt);
        });

        // Render lokasi pertama dari daftar yang disaring
        if (filteredKeys.length > 0) {
            renderWikiLocation(filteredKeys[0]);
        } else {
            if (wikiTableBody) wikiTableBody.innerHTML = '';
            if (wikiCoordsDisplay) wikiCoordsDisplay.innerHTML = '📍 Koordinat Masuk Goa: -';
        }
    }

    // Fungsi untuk mencari drop item secara global di seluruh wilayah & monster
    const wikiSearchInput = document.getElementById('wiki-search-input');

    function renderWikiSearchResults(query) {
        if (!wikiTableBody || !wikiCoordsDisplay) return;
        wikiTableBody.innerHTML = '';
        
        const cleanQuery = query.toLowerCase().trim();
        if (!cleanQuery) {
            // Jika kosong, kembalikan ke peta terpilih di dropdown
            if (wikiLocationSelect) {
                renderWikiLocation(wikiLocationSelect.value);
            }
            return;
        }

        wikiCoordsDisplay.innerHTML = `🔍 Hasil pencarian item drop: <span style="color:#8c1a1a; font-weight:800;">"${query}"</span>`;

        let html = '';
        let matchCount = 0;

        Object.keys(wikiData).forEach(locationName => {
            const locationData = wikiData[locationName];
            const mobs = locationData.mobs || {};
            
            Object.keys(mobs).forEach(mobKey => {
                const dropList = mobs[mobKey] || [];
                
                // Cari apakah ada drop item yang namanya mengandung query
                const matches = dropList.some(itemKey => {
                    const cleanName = translateItemName(itemKey).toLowerCase();
                    return cleanName.includes(cleanQuery);
                });
                
                if (matches) {
                    matchCount++;
                    const formattedMobName = getWikiMobName(mobKey);
            const mobMetaHtml = getWikiMobMetaHtml(mobKey);
                    
                    const dropsHtml = dropList.map(itemKey => {
                        const cleanName = translateItemName(itemKey);
                        const itemData = itemsDb[itemKey.toLowerCase().trim()];
                        const iconId = itemData && itemData.icon !== undefined ? Number(itemData.icon) : null;
                        const iconColor = itemData && itemData.color ? itemData.color : 0;
                        
                        const filterStyle = getIconFilter(iconColor);
                        const imgHtml = Number.isInteger(iconId) && iconId >= 0
                            ? `<span class="wiki-drop-icon-box"><img src="assets/all_item_aset/${iconId}.png" alt="${cleanName}" class="wiki-drop-icon" onload="fitWikiDropIcon(this)" style="${filterStyle}"></span>`
                            : '';
                        
                        // Highlight/sorot badge item yang cocok dengan pencarian
                        const isMatch = cleanName.toLowerCase().includes(cleanQuery);
                        const highlightStyle = isMatch 
                            ? 'background-color: #ffe680; border: 1px solid #cca300; color: #806600;' 
                            : 'background-color: #ffffff; border: 1px solid #d1b3ff; color: #5700b3;';
                        
                        return `<span class="wiki-drop-badge${isMatch ? ' wiki-drop-match' : ''}" style="display:inline-flex; align-items:center; padding:2px 8px; border-radius:4px; font-size:12px; margin:2px; font-family:\'Montserrat\', sans-serif; ${highlightStyle}">${imgHtml}<span style="vertical-align:middle;">${cleanName}</span></span>`;
                    }).join(' ');

                    const mobImgHtml = getMobImageHtml(mobKey, formattedMobName);

                    html += `
                        <tr style="border-bottom: 1px solid rgba(140, 107, 47, 0.15);">
                            <td style="padding: 10px 10px; color: #8c1a1a; font-weight: 800; text-transform: capitalize; font-size:14px; vertical-align: middle;">
                                <span style="color: #666; font-size: 11px; display: block; font-weight: normal; margin-bottom: 2px;">📍 ${locationName}</span>
                                <div style="display: flex; align-items: center;">
                                    ${mobImgHtml}
                                    <span class="wiki-mob-copy"><strong class="wiki-mob-name">${formattedMobName}</strong><span class="wiki-mob-meta">${mobMetaHtml}</span></span>
                                </div>
                            </td>
                            <td style="padding: 10px 10px; text-align: left; vertical-align: middle;">${dropsHtml}</td>
                        </tr>
                    `;
                }
            });
        });

        if (matchCount === 0) {
            wikiTableBody.innerHTML = `<tr><td colspan="2" style="text-align: center; padding: 20px 0; color: #666; font-style: italic;">Tidak ada monster yang menjatuhkan item dengan kata kunci "${query}".</td></tr>`;
        } else {
            wikiTableBody.innerHTML = html;
        fitWikiDropIcons(wikiTableBody);
        }
    }

    // Bind event input pada kolom pencarian drop wiki
    if (wikiSearchInput) {
        wikiSearchInput.addEventListener('input', (e) => {
            renderWikiSearchResults(e.target.value);
        });
    }

    // Bind event perubahan dropdown wilayah
    if (wikiRegionSelect) {
        wikiRegionSelect.addEventListener('change', (e) => {
            if (wikiSearchInput) wikiSearchInput.value = '';
            filterWikiLocations(e.target.value);
        });
    }

    // Bind event perubahan dropdown lokasi/goa
    if (wikiLocationSelect) {
        wikiLocationSelect.addEventListener('change', (e) => {
            if (wikiSearchInput) wikiSearchInput.value = '';
            renderWikiLocation(e.target.value);
        });
    }

    // Bind trigger klik menu sidebar kiri
    if (leftNavWikiBtn && leftNavWikiBtn.getAttribute('href') === '#') {
        leftNavWikiBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showDatabaseView(wikiPanel);
            if (wikiSearchInput) wikiSearchInput.value = '';
            
            // Pilih wilayah Buya secara bawaan dan saring lokasinya
            if (wikiRegionSelect) {
                wikiRegionSelect.value = 'buya';
                filterWikiLocations('buya');
            }
        });
    }

    // Bind tombol KEMBALI
    if (btnCloseWiki) {
        btnCloseWiki.addEventListener('click', (e) => {
            e.preventDefault();
            hideDatabaseView();
        });
    }

    // ==========================================================================
    // 7. WIKI NEXIA (MENU KREASI / CRAFTING) INTERACTIVITY LOGIC
    // ==========================================================================
    function getItemCategory(typeId) {
        const type = parseInt(typeId);
        if (type === 3) return 'senjata';
        if (type === 4) return 'baju';
        if (type === 5) return 'tameng';
        if (type === 6) return 'topi';
        if (type >= 7 && type <= 17) return 'acc';
        return 'misc';
    }

    function renderCreations(filterKeyword = '') {
        if (!creationsTableBody) return;
        creationsTableBody.innerHTML = '';

        const keyword = filterKeyword.toLowerCase().trim();
        const filteredCreations = creationsData.filter(recipe => {
            // Filter berdasarkan kata kunci pencarian
            const resultItemRealName = translateItemName(recipe.result).toLowerCase();
            const matchesSearch = resultItemRealName.includes(keyword) || recipe.result.toLowerCase().includes(keyword);
            if (!matchesSearch) return false;

            // Ambil tipe dari database lokal itemsDb
            const itemData = itemsDb[recipe.result.toLowerCase().trim()];
            const typeId = itemData ? itemData.type : 18;

            // Filter berdasarkan kategori/tipe item
            const itemCat = getItemCategory(typeId);
            if (currentCreationType !== 'all' && itemCat !== currentCreationType) return false;

            return true;
        });

        if (filteredCreations.length === 0) {
            creationsTableBody.innerHTML = `<tr><td colspan="3" style="text-align: center; padding: 20px 0; color: #666; font-style: italic;">Tidak ada resep kreasi yang cocok dengan filter aktif.</td></tr>`;
            return;
        }

        let html = '';
        filteredCreations.forEach(recipe => {
            const resultName = translateItemName(recipe.result);
            
            // Ambil icon dan color dari itemsDb
            const itemData = itemsDb[recipe.result.toLowerCase().trim()];
            const iconId = itemData && itemData.icon !== undefined ? Number(itemData.icon) : null;
            const iconColor = itemData && itemData.color ? itemData.color : 0;
            
            // Terapkan filter pewarnaan berdasarkan index color
            const filterStyle = getIconFilter(iconColor);

            const imgHtml = Number.isInteger(iconId) && iconId >= 0
                ? `<img src="assets/all_item_aset/${iconId}.png" alt="${resultName}" style="width: 38px; height: 38px; image-rendering: pixelated; display: block; margin: 0 auto; object-fit: contain; ${filterStyle}">`
                : `<div style="width: 38px; height: 38px; display: flex; align-items: center; justify-content: center; font-size: 16px; background-color: rgba(0,0,0,0.05); border-radius: 4px; margin: 0 auto;">❓</div>`;

            // Format ingredients
            let ingredientsHtml = recipe.ingredients.map(ing => {
                const ingRealName = translateItemName(ing.item);
                return `<span class="wiki-drop-badge" style="display:inline-block; background-color:#e6dfd3; border:1px solid #c2b69d; color:#1a0b01; padding:2px 6px; border-radius:4px; font-size:11.5px; margin:2px; font-family:\'Montserrat\', sans-serif;">${ingRealName} x${ing.amount}</span>`;
            }).join(' ');

            html += `
                <tr style="border-bottom: 1px solid rgba(140, 107, 47, 0.15);">
                    <td style="text-align: center; vertical-align: middle; padding: 6px 10px;">${imgHtml}</td>
                    <td style="padding: 12px 10px; color: #8c1a1a; font-weight: 800; font-size:14px; vertical-align: middle;">${resultName}</td>
                    <td style="padding: 12px 10px; text-align: left; vertical-align: middle;">${ingredientsHtml}</td>
                </tr>
            `;
        });
        creationsTableBody.innerHTML = html;
    }

    // Bind event klik tab tipe item
    creationTypeButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            creationTypeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCreationType = btn.getAttribute('data-type');
            renderCreations(creationSearchInput.value);
        });
    });

    // Bind event input pencarian resep
    if (creationSearchInput) {
        creationSearchInput.addEventListener('input', (e) => {
            renderCreations(e.target.value);
        });
    }

    // Bind trigger klik menu sidebar kiri
    if (leftNavCreationsBtn) {
        leftNavCreationsBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showDatabaseView(creationsPanel);
            
            // Reset filter ke default 'all'
            currentCreationType = 'all';
            creationTypeButtons.forEach(b => b.classList.remove('active'));
            const defaultTypeBtn = document.querySelector('.creation-type-btn[data-type="all"]');
            if (defaultTypeBtn) defaultTypeBtn.classList.add('active');
            
            if (creationSearchInput) creationSearchInput.value = '';
            renderCreations();
        });
    }

    // Bind tombol KEMBALI
    if (btnCloseCreations) {
        btnCloseCreations.addEventListener('click', (e) => {
            e.preventDefault();
            hideDatabaseView();
        });
    }

    // 8. BTN CLICKS INTERACTIVITY (Feedback for User)
    const playBtn = document.querySelector('.btn-red');
    const downloadBtn = document.querySelector('.btn-blue');
    
    if (playBtn) {
        playBtn.addEventListener('click', (e) => {
            e.preventDefault();
            alert('Mempersiapkan Game Client... Silakan unduh client terlebih dahulu untuk bermain!');
        });
    }
    
    if (downloadBtn) {
        downloadBtn.addEventListener('click', (e) => {
            e.preventDefault();
            alert('Menghubungkan ke Server Download... Mengunduh NexiaClassic_v2.5.3.zip');
        });
    }
});
