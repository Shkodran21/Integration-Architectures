//Backend
const environment = {
    production: false,
    port: 8080,
    defaultAdminPassword: '5$c3inw%',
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
    corsOrigins: ['http://localhost:4200'],
    syncOnStart: true
};

console.log(environment.db.uri);
exports.default = environment;
