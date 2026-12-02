/**
 * Das Modul besteht aus der asynchronen Funktion {@linkcode sendmail} für das
 * Verschicken von Emails.
 * @packageDocumentation
 */

import { type SMTPTransportOptions, type SendMailOptions, createTransport } from 'nodemailer';
import { getConfig } from '../config/config.mts';
import { getLogger } from '../logger/logger.mts';

/** Typdefinition für das Senden einer Email. */
export type SendMailParams = {
    /** Subject für die Email. */
    readonly subject: string;
    /** Body für die Email. */
    readonly body: string;
    /** Empfänger; ohne Angabe gilt der Wert aus der Konfiguration. */
    readonly to?: string;
};

const logger = getLogger('sendmail');

const config = await getConfig();
const { enabled, from, host, port, to: defaultTo } = config.mail;

export const options: SMTPTransportOptions = {
    host,
    port,
    secure: false,

    // Googlemail:
    // service: 'gmail',
    // auth: {
    //     user: 'Meine.Benutzerkennung@gmail.com',
    //     pass: 'mypassword'
    // }

    logger: config.mail.logger,
} as const;

/**
 * Email mit Subject und Inhalt asynchron senden.
 * @param subject Subject vom Typ string.
 * @param body Inhalt vom Typ string.
 * @param to Empfänger, optional
 * @returns Promise mit void
 */
export const sendmail = async ({ subject, body, to = defaultTo }: SendMailParams) => {
    if (!enabled) {
        logger.warn('Mail deaktiviert');
        return;
    }

    const mailOptions: SendMailOptions = { from, to, subject, html: body };
    logger.debug('mailOptions=%o', mailOptions);

    try {
        await createTransport(options).sendMail(mailOptions); // NOSONAR
    } catch (err) {
        // ein Fehler beim Mailversand darf das Anlegen eines Gastes nicht verhindern
        logger.warn('Fehler %o', err as object);
    }
};
