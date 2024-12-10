//Backend

const environment = {
    production: true,
    port: 8080,
    defaultAdminPassword: 'c3uz#3zd',
    db: {
        host: 'iar-mongo.inf.h-brs.de',
        port: 27017,
        username: 'tybw',
        password: 'tybw!',
        authSource: 'tybw',
        name: 'tybw',
        get uri() {
            return `mongodb://${this.username}:${this.password}@${this.host}:${this.port}/${this.name}?authSource=${this.authSource}`;
        }
    },
    corsOrigins: [
        'http://iar-frontend.inf.h-brs.de'
    ]
};

exports.default = environment;
