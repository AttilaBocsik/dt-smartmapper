import { Injectable } from '@angular/core';
import { Network } from '@ionic-native/network';
import { SocketHandlerService } from '../services/socket-handler.service'
import { User } from '../classes/user.class'
import { Storage } from '@ionic/storage';
import { SQLControllerService } from './sql-controller.service';
import { AttributeSchema } from '../classes/attribute-schema.class';
import { PositionService } from '../services/position.service';

@Injectable()
export class AppManagerService {

  public isOnline : boolean = false

  constructor(private network: Network,
    private storage: Storage,
    private user: User,
    private sqlController:SQLControllerService,
    private attributeSchema:AttributeSchema,
    private positionService:PositionService,
    private socketHandlerService:SocketHandlerService)
  {

  }

  async init():Promise<Boolean>
  {
    return new Promise<Boolean>(async (resolve: Function, reject: Function) => {

      this.processNetworkStatus(this.network.type)

      if(this.isOnline)
      {
        this.onlineInit()
      } else {
        this.offlineInit()
      }

      let connectSubscription = this.network.onConnect().subscribe(() => {
        setTimeout(() => {
          this.processNetworkStatus(this.network.type)
          if(this.isOnline) this.onlineInit()
        }, 3000)
      })

      let disconnectSubscription = this.network.onDisconnect().subscribe(() => {
        this.isOnline = false
      })

    })
  }

  private onlineInit()
  {
    return new Promise<Boolean>(async (resolve: Function, reject: Function) => {
      this.storage.get('sessionId').then(async (sessionId: string) => {
        if (sessionId != null && typeof sessionId == 'string' && sessionId != '') {
          let sessCheck = await this.user.checkSession({id:sessionId})
          if(sessCheck.success) {
            this.socketHandlerService.connect(sessionId)
            this.sqlController.connectToDb()
            await this.attributeSchema.refreshLocalSchemaListFromCloud()
          } else { //TODO: csak invalid sess esetén!
            this.storage.set('sessionId', '')
            this.storage.set('sessionExp', '')
            this.storage.set('accountData', '')
          }
        }
      })
    })
  }

  private offlineInit()
  {
    return new Promise<Boolean>(async (resolve: Function, reject: Function) => {
      try {
        this.storage.get('sessionId').then(async (sessionId: string) => {
          this.storage.get('sessionExp').then(async (sessionExp: string) => {
            if (sessionId != null && typeof sessionId == 'string' && sessionId != '' && sessionExp != null && sessionExp != '') {
              this.storage.get('accountData').then(async (accountData: any) => {
                accountData = JSON.parse(accountData)
                if(typeof accountData.email == 'string' && typeof accountData.firstName == 'string' && typeof accountData.lastName == 'string' && typeof accountData.id == 'string' && accountData.permissions instanceof Array)
                {
                  this.user.processSessionAndAccountData({id: sessionId, expiry: sessionExp}, accountData )
                  this.sqlController.connectToDb()
                }
              })
            }
          })
        })
      } catch (ex) {
        console.error('Cannot offlineint app:', ex)
      }
    })
  }

  public logout()
  {
    this.storage.set('sessionId', '')
    this.storage.set('sessionExp', '')
    this.storage.set('accountData', '')
    this.user.id = ''
    this.user.firstName = ''
    this.user.lastName = ''
    this.user.email = ''
    this.user.permissions = []
    this.user.isLoggedIn.next(false)
    this.user.sessionId = ''
    this.user.sessionExp = ''
  }

  private processNetworkStatus(status:string)
  {
    let appropriateStatuses = [ 'ethernet', 'wifi', '2g', '3g', '4g', 'cellular']
    this.isOnline = appropriateStatuses.indexOf(status.toLowerCase()) > -1 ? true : false
  }
}
