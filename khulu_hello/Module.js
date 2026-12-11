/*
 * khulu_hello - hello world test extension for PILOT.
 *
 * Purpose: prove the chain "host - register - switch on" before anything real is built.
 * It adds one tab with a small self-test page. It changes nothing in PILOT and it only
 * reads: the object list is read once, when the button on the page is pressed.
 *
 * Version marker: khulu_hello 0.1.0
 */
Ext.define('Store.khulu_hello.Module', {
    extend: 'Ext.Component',

    extName: 'khulu_hello',
    extVersion: '0.1.0',
    extDate: '11 Dec 2026',

    /* Called by PILOT when the extension is switched on for the current user. */
    initModule: function () {
        try {
            this.start();
        } catch (e) {
            if (window.console) {
                console.error('khulu_hello: could not start', e);
            }
        }
    },

    start: function () {
        var me = this,
            mainPanel,
            navTab;

        if (window.__khulu_hello_started) {
            return;
        }
        if (!window.skeleton || !skeleton.navigation || !skeleton.mapframe ||
                !Ext.ClassManager.get('Pilot.utils.LeftBarPanel')) {
            if (window.console) {
                console.warn('khulu_hello: PILOT containers not found, not started');
            }
            return;
        }
        window.__khulu_hello_started = true;

        me.state = {
            asset: 'Checking...',
            settings: 'Checking...',
            objects: 'Not read yet - press the button above'
        };

        me.tableCmp = Ext.create('Ext.Component', {
            html: me.tableHtml()
        });

        /* The page shown in the main area when the tab is selected. */
        mainPanel = Ext.create('Ext.panel.Panel', {
            cls: 'khulu-hello',
            scrollable: true,
            bodyPadding: 24,
            items: [
                {
                    xtype: 'component',
                    html: '<div class="khulu-hello-head" style="margin-bottom:16px;">' +
                        '<div style="font-size:22px;font-weight:600;">Khulu test extension</div>' +
                        '<div style="margin-top:6px;opacity:0.75;">Hello world. If you can read this, ' +
                        'the extension code is running inside PILOT for your login.</div>' +
                        '</div>'
                },
                {
                    xtype: 'button',
                    text: 'Count my trucks',
                    iconCls: 'fa fa-truck',
                    handler: function (btn) {
                        me.countObjects(btn);
                    }
                },
                me.tableCmp
            ]
        });

        /* The tab itself, next to Main, History, Reports and the rest. */
        navTab = Ext.create('Pilot.utils.LeftBarPanel', {
            title: 'Khulu Test',
            iconCls: 'fa fa-flask',
            iconAlign: 'top',
            minimized: true,
            items: [
                {
                    xtype: 'panel',
                    title: 'Khulu Test',
                    iconCls: 'fa fa-flask',
                    bodyPadding: 16,
                    html: '<div style="line-height:1.5;">Test extension, version ' + me.extVersion + '.<br>' +
                        'It adds this tab only and changes nothing in PILOT.</div>'
                }
            ]
        });

        navTab.map_frame = mainPanel;
        skeleton.navigation.add(navTab);
        skeleton.mapframe.add(mainPanel);

        me.mainPanel = mainPanel;
        me.navTab = navTab;

        me.loadStyles();
        me.readSettings();
    },

    /* The self-test table. Every value is text and is encoded before it is shown. */
    tableHtml: function () {
        var me = this,
            enc = Ext.String.htmlEncode,
            conf = window.global_conf || {},
            cell = 'padding:8px 12px;border-bottom:1px solid rgba(128,128,128,0.35);' +
                'text-align:left;vertical-align:top;',
            rows = [
                ['Extension loaded', 'Yes - ' + me.extName + ' ' + me.extVersion + ' (' + me.extDate + ')'],
                ['Signed in as', conf.fullname ? String(conf.fullname) : 'Not shown by PILOT'],
                ['File served through PILOT (style.css)', me.state.asset],
                ['Settings from the Admin panel', me.state.settings],
                ['Objects this login can see', me.state.objects]
            ],
            html = '<table class="khulu-hello-table" style="margin-top:16px;border-collapse:collapse;">';

        Ext.each(rows, function (row) {
            html += '<tr><th style="' + cell + 'font-weight:600;white-space:nowrap;">' + enc(row[0]) + '</th>' +
                '<td style="' + cell + '">' + enc(row[1]) + '</td></tr>';
        });

        return html + '</table>';
    },

    refresh: function () {
        if (this.tableCmp && !this.tableCmp.destroyed) {
            this.tableCmp.update(this.tableHtml());
        }
    },

    /* Loads style.css through PILOT's own address. Proves that PILOT forwards our files. */
    loadStyles: function () {
        var me = this,
            link = document.createElement('link');

        link.setAttribute('rel', 'stylesheet');
        link.setAttribute('type', 'text/css');
        link.onload = function () {
            me.state.asset = 'Loaded';
            me.refresh();
        };
        link.onerror = function () {
            me.state.asset = 'Not loaded';
            me.refresh();
        };
        link.setAttribute('href', '/store/' + me.extName + '/style.css');
        document.head.appendChild(link);
    },

    /* Reads the key and value pairs set for this extension in the Admin panel. */
    readSettings: function () {
        var me = this;

        if (!window.Pilot || !Pilot.Extensions || !Pilot.Extensions.getSettings) {
            me.state.settings = 'This PILOT version has no settings reader';
            me.refresh();
            return;
        }

        Pilot.Extensions.getSettings(me.extName).then(function (settings) {
            var keys = Ext.Object.getKeys(settings || {}),
                parts = [];

            Ext.each(keys, function (key) {
                parts.push(key + ' = ' + String(settings[key]));
            });
            me.state.settings = keys.length ? (keys.length + ' found: ' + parts.join(', ')) : 'None set';
            me.refresh();
        }, function (err) {
            me.state.settings = 'Could not be read (' + ((err && err.message) || 'no reason given') + ')';
            me.refresh();
        });
    },

    /* Reads the object list of the logged-in user, once, and counts it. Read only. */
    countObjects: function (btn) {
        var me = this;

        if (btn) {
            btn.disable();
        }
        me.state.objects = 'Reading...';
        me.refresh();

        Ext.Ajax.request({
            url: '/ax/tree.php',
            method: 'GET',
            params: {
                vehs: 1,
                state: 1
            },
            success: function (response) {
                var data = Ext.decode(response.responseText, true),
                    totals = {
                        groups: 0,
                        objects: 0
                    };

                if (Ext.isArray(data)) {
                    me.walk(data, totals);
                    me.state.objects = Ext.util.Format.number(totals.objects, '0,000') + ' objects in ' +
                        Ext.util.Format.number(totals.groups, '0,000') + ' groups';
                } else {
                    me.state.objects = 'PILOT answered, but not with a list';
                }
                if (btn) {
                    btn.enable();
                }
                me.refresh();
            },
            failure: function (response) {
                me.state.objects = 'Could not be read (status ' +
                    ((response && response.status) || 'unknown') + ')';
                if (btn) {
                    btn.enable();
                }
                me.refresh();
            }
        });
    },

    /* The list is a tree: groups hold children, anything without children is an object. */
    walk: function (nodes, totals) {
        var me = this;

        Ext.each(nodes || [], function (node) {
            if (node && Ext.isArray(node.children)) {
                totals.groups += 1;
                me.walk(node.children, totals);
            } else if (node) {
                totals.objects += 1;
            }
        });
    }
});
