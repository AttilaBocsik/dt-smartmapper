import { Injectable } from '@angular/core';
import { HttpCommunicatorService } from '../services/http-communicator.service'
import { AsyncResponse } from '../models/async-response.model'
import { config } from '../config'
import { Storage } from '@ionic/storage';
import * as Rx from 'rxjs'
@Injectable()
export class User {

  public id : string = ''
  public firstName : string = ''
  public lastName : string = ''
  public email : string = ''
  public permissions : Array<string> = []
  public isLoggedIn : Rx.BehaviorSubject<boolean> = new Rx.BehaviorSubject(false)

  public sessionId : string = ''
  public sessionExp : string = ''
  constructor(private httpCommunicatorService: HttpCommunicatorService,
  private storage: Storage)
  {

  }

  public async login(email:string, password:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes =  await this.httpCommunicatorService.unauthorizedRequest('POST', {data:{email:email, password:password}}, config.ACCOUNT_MANAGER_HOST, Number(config.ACCOUNT_MANAGER_PORT), '/login', Number(config.HTTP_REQUEST_TIMEOUT))
        if(reqRes.success == true) {
          this.processSessionAndAccountData(reqRes.data.session, reqRes.data.account)
          return resolve({success: true, data: reqRes.data, message: null})
        }
        return resolve({success: false, data: {}, message: reqRes.message})
      } catch (ex) {
        console.error('Login service loginUser error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  public async checkSession(session:{id:string}) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.unauthorizedRequest('POST', {data:{session:session}}, config.ACCOUNT_MANAGER_HOST, Number(config.ACCOUNT_MANAGER_PORT), '/checksession', Number(config.HTTP_REQUEST_TIMEOUT))
        if(reqRes.success == true) {
          this.processSessionAndAccountData(reqRes.data.session, reqRes.data.account)
          return resolve({success: true, data: reqRes.data, message: null})
        }
        return resolve({success: false, data: {}, message: reqRes.message})
      } catch (ex) {
        console.error('Login service c error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  public processSessionAndAccountData(session: {id:string, expiry: string}, account:{id:string, firstName:string, lastName:string, email:string, permissions: Array<string>})
  {
    this.storage.set('sessionId', session.id)
    this.storage.set('sessionExp', session.expiry)
    this.storage.set('accountData', JSON.stringify(account))
    this.setId(account.id)
    this.setIsLoggedIn(true)
    this.setFirstName(account.firstName)
    this.setLastName(account.lastName)
    this.setEmail(account.email)
    this.setPermissions(account.permissions)

    this.setSessionId(session.id)
    this.setSessionExp(session.expiry)
  }

  //Getters&setters
  setId(_id:string) { this.id = _id}
  setFirstName(_firstName:string) { this.firstName = _firstName}
  setLastName(_lastName:string) { this.lastName= _lastName}
  setEmail(_email:string) { this.email = _email}
  setPermissions(_permissions: Array<string>) { this.permissions = _permissions}
  setIsLoggedIn(_isLoggedIn: boolean) { this.isLoggedIn.next(_isLoggedIn)}

  setSessionId(_sessionId:string) { this.sessionId = _sessionId}
  setSessionExp(_sessionExp:string) { this.sessionExp = _sessionExp}

  getId() { return this.id }
  getFirstName() { return this.firstName}
  getLastName() { return this.lastName}
  getEmail() { return this.email}
  getPermissions() { return this.permissions}

  getSessionId() { return this.sessionId}
  getSessionExp() { return this.sessionExp}
  getIsLoggedIn() { return this.isLoggedIn.value}
}
