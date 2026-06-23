'use strict';

/**
 * customActivity.js
 *
 * Bridges the SFMC Journey Builder iframe and the Clerk SMS
 * configuration UI using the Postmonger event bus.
 *
 * Lifecycle:
 *   1. Iframe loads → trigger 'ready'
 *   2. JB responds  → 'initActivity' with saved payload
 *   3. User fills form
 *   4. User clicks "Done" in JB chrome → 'clickedNext'
 *   5. We gather form data, update inArguments, trigger 'updateActivity'
 */

var connection = new Postmonger.Session();
var payload    = {};

/* ── Listen for Journey Builder events ──────────────────── */
connection.on('initActivity', onInitActivity);
connection.on('clickedNext',  onClickedNext);
connection.on('clickedBack',  onClickedBack);
connection.on('gotoStep',     onGotoStep);

/* ── Signal that the iframe is ready ────────────────────── */
connection.trigger('ready');

/**
 * Called by Journey Builder with the current activity configuration.
 * Populates the form with any previously-saved values.
 */
function onInitActivity(data) {
    payload = data || {};

    // Ensure the expected structure exists
    if (!payload.arguments)                          payload.arguments = {};
    if (!payload.arguments.execute)                  payload.arguments.execute = {};
    if (!payload.arguments.execute.inArguments)       payload.arguments.execute.inArguments = [{}];
    if (!payload.metaData)                           payload.metaData = {};

    var inArgs = payload.arguments.execute.inArguments[0] || {};

    // Populate form fields with saved values
    setValue('sender', inArgs.sender || '');
    setValue('phone',  inArgs.phone  || '');
    setValue('body',   inArgs.body   || '');

    // Configure the "Done" button in the JB chrome
    connection.trigger('updateButton', {
        button:  'next',
        text:    'Done',
        visible: true
    });
}

/**
 * Called when the marketer clicks "Done" in the Journey Builder UI.
 * Gathers form data, validates, and pushes the config back to JB.
 */
function onClickedNext() {
    var sender = getValue('sender');
    var phone  = getValue('phone');
    var body   = getValue('body');

    // Basic client-side validation
    if (!phone) {
        alert('Please enter the recipient phone data binding expression.');
        return;
    }
    if (!body) {
        alert('Please enter a message body.');
        return;
    }

    // Update the activity payload with the form values
    payload.arguments.execute.inArguments = [{
        phone:  phone,
        body:   body,
        sender: sender
    }];

    // Mark the activity as configured so JB enables execution
    payload.metaData.isConfigured = true;

    // Push the updated payload back to Journey Builder
    connection.trigger('updateActivity', payload);
}

function onClickedBack() {
    connection.trigger('prevStep');
}

function onGotoStep(step) {
    // Single-step activity — nothing to navigate
}

/* ── Helpers ────────────────────────────────────────────── */
function setValue(id, val) {
    var el = document.getElementById(id);
    if (el) el.value = val;
}

function getValue(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : '';
}
