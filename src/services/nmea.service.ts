import { Injectable } from '@angular/core';
import { AsyncResponse } from '../models/async-response.model'
import { config } from '../config'
import { Plugin, Cordova, CordovaProperty, CordovaInstance, IonicNativePlugin } from '@ionic-native/core'

@Plugin({
    pluginName: 'nmea',
    plugin: 'cordova-plugin-nmea',
    pluginRef: 'Nmea',
    repo: 'https://AttilaBocsik@bitbucket.org/AttilaBocsik/cordova-plugin-nmea.git',
    platforms: ['Android']
})

@Injectable()
export class NmeaService {

    constructor() {
    
    }

    @Cordova()
    testNmea(arg1: any): Promise<string> { return }

    @Cordova()
    startNmea(arg1: any): Promise<string> { return }

    @Cordova()
    stopNmea(arg1: any): Promise<string> { return }

    @Cordova()
    getNmeaGga(arg1: any): Promise<string> { return }

    @Cordova()
    getNmeaGll(arg1: any): Promise<string> { return }

    @Cordova()
    getNmeaGrs(arg1: any): Promise<string> { return }

    @Cordova()
    getNmeaGsa(arg1: any): Promise<string> { return }

    @Cordova()
    getNmeaGst(arg1: any): Promise<string> { return }

    @Cordova()
    getNmeaGsv(arg1: any): Promise<string> { return }

    @Cordova()
    getNmeaRmc(arg1: any): Promise<string> { return }

    @Cordova()
    getNmeaZda(arg1: any): Promise<string> { return }

}