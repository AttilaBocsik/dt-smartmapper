import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model';
import { SQLControllerService } from '../sql-controller.service';
import { SQLiteResult } from '../../models/sqlite-result.model';
import { User } from '../../classes/user.class';
import { IImage } from '../../models/image.model'

@Injectable()
export class ImageLocalDbService {
    public photos: Array<any> = []
    constructor(private sqlController: SQLControllerService, private user: User) { }

    /**
    * Fényképek mentése adatbázisba
    * @param clientId
    * @param uuid
    * @param syncAction
    * @param projectClientId
    * @param layerClientId
    * @param featureClientId
    * @param owner
    */
    async createImage(clientId: string, uuid: string, syncAction: string, projectClientId: string, layerClientId: string, featureClientId: string, owner: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                //TODO: Unsafe, fix!
                await this.deleteImage(clientId)

                let imageToSave = {
                    clientId: clientId,
                    uuid: uuid,
                    syncAction: syncAction,
                    projectClientId: projectClientId,
                    layerClientId: layerClientId,
                    featureClientId: featureClientId,
                    owner: owner
                }
                let sql = 'INSERT INTO images (clientId, uuid, syncAction, projectClientId, layerClientId, featureClientId, owner ) VALUES (?,?,?,?,?,?,?)'
                this.sqlController.db.executeSql(sql, [imageToSave.clientId, imageToSave.uuid, imageToSave.syncAction, imageToSave.projectClientId, imageToSave.layerClientId, imageToSave.featureClientId, imageToSave.owner])
                    .then(async (dbRes: SQLiteResult) => {
                        return resolve({ success: true, data: { image: imageToSave }, message: '' })
                    }, (error: any) => {
                        //TODO: Log service integration
                        console.error('ImageLocalService/createImage-executeSql error. Ex:', error)
                        return resolve({ success: false, data: {}, message: 'applicationError' })
                    })

            } catch (ex) {
                console.error('ImageLocalService/createImage error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Törlés fénykép kliens azonosító alapján
     * @param clientId
     */
    async deleteImage(clientId: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                this.sqlController.db.executeSql('DELETE FROM images WHERE clientId=?', [clientId]).then((dbRes: SQLiteResult) => {
                    if (dbRes.rowsAffected != 1) return resolve({ success: false, data: {}, message: 'imageNotFound' })
                    return resolve({ success: true, data: {}, message: '' })
                }, (error) => {
                    console.log('deleteFromDb error:', error)
                    return resolve(false)
                })

            } catch (ex) {
                console.error('ImageLocalService/deleteImage error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
    *Image törlése DB-ből layer szerint
    */
    async deleteImageFromDbByLayer(projectClientId: string, layerClientId: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                this.sqlController.db.executeSql('DELETE FROM images WHERE owner=? AND projectClientId=? AND layerClientId=?', [this.user.getId(), projectClientId, layerClientId]).then((dbRes: SQLiteResult) => {
                    return resolve({ success: true, data: {}, message: '' })
                }, (error) => {
                    console.log('deleteImageFromDb error:', error)
                    return resolve(false)
                })
            } catch (ex) {
                //TODO: Log service integration
                console.error('imageLocalDbService/deleteImageFromDbByLayer error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Lézetik-e a local db-ben az adott Fényképet azonosító uuid
     */
    async isClientIdExists(clientId: string): Promise<boolean> {
        return new Promise<boolean>((resolve: Function) => {
            if (clientId == '' || typeof clientId == undefined || clientId == null) return resolve(false)
            this.sqlController.db.executeSql('SELECT * FROM images WHERE clientId=?', [clientId]).then((dbRes: SQLiteResult) => {
              console.log("isclientId: ", dbRes)
                return resolve(dbRes.rows.length > 0)
            }, (error) => {
                console.log('isClientIdExists error:', error)
                return resolve(false)
            })
        })
    }

    /**
     * imageList lekérése syncAction szerint
     */
    public async getImageListBySyncAction(layerClientId: string, projectClientId: string, syncAction: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                this.sqlController.db.executeSql("SELECT * FROM images WHERE owner=? AND layerClientId=? AND projectClientId=? AND syncAction=?", [this.user.getId(), layerClientId, projectClientId, syncAction]).then((dbRes: SQLiteResult) => {
                    let imageList: Array<IImage> = []
                    for (let i = 0; i < dbRes.rows.length; i++) {
                        let tmpFt = dbRes.rows.item(i)
                        imageList.push(tmpFt)
                    }
                    return resolve({ success: true, data: { imageList: imageList }, message: '' })
                }, (error) => {
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                //TODO: Log service integration
                console.error('imageLocalDbService/getImageListBySyncAction error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Image List lekérése
     * @param layerClientId
     * @param projectClientId
     */
    public async getImageList(layerClientId: string, projectClientId: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                this.sqlController.db.executeSql("SELECT * FROM images WHERE owner=? AND layerClientId=? AND projectClientId=?", [this.user.getId(), layerClientId, projectClientId]).then((dbRes: SQLiteResult) => {
                    let imageList: Array<IImage> = []
                    for (let i = 0; i < dbRes.rows.length; i++) {
                        let tmpFt = dbRes.rows.item(i)
                        imageList.push(tmpFt)
                    }
                    return resolve({ success: true, data: { imageList: imageList }, message: '' })
                }, (error) => {
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                //TODO: Log service integration
                console.error('imageLocalDbService/getImageList error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Image List lekérése
     * @param layerClientId
     * @param projectClientId
     */
    public async getImageUuidList(layerClientId: string, projectClientId: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                this.sqlController.db.executeSql("SELECT * FROM images WHERE owner=? AND layerClientId=? AND projectClientId=?", [this.user.getId(), layerClientId, projectClientId]).then((dbRes: SQLiteResult) => {
                    let imageUuidList: Array<any> = []
                    for (let i = 0; i < dbRes.rows.length; i++) {
                        let tmpFt = dbRes.rows.item(i).uuid
                        imageUuidList.push(tmpFt)
                    }
                    return resolve({ success: true, data: { imageUuidList: imageUuidList }, message: '' })
                }, (error) => {
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                //TODO: Log service integration
                console.error('imageLocalDbService/getImageUuidList error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Images uuid módosítás
     * @param clientId
     * @param layerClientId
     * @param projectClientId
     * @param uuid
     */
    public async setUuid(clientId: string, layerClientId: string, projectClientId: string, uuid: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                this.sqlController.db.executeSql("UPDATE images SET uuid=? WHERE clientId=? AND owner=? AND layerClientId=? AND projectClientId=?", [uuid, clientId, this.user.getId(), layerClientId, projectClientId]).then((dbRes: SQLiteResult) => {
                    if (dbRes.rowsAffected != 1) return resolve({ success: false, data: {}, message: 'imageNotFound' })
                    return resolve({ success: true, data: { uuid: uuid }, message: '' })
                }, (error) => {
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                //TODO: Log service integration
                console.error('imageLocalDbService/setUuid error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Image lekérése uuid szerint
     * @param layerClientId
     * @param projectClientId
     * @param uuid
     */
    public async getUuid(layerClientId: string, projectClientId: string, uuid: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                this.sqlController.db.executeSql("SELECT * FROM images WHERE uuid=? AND owner=? AND layerClientId=? AND projectClientId=?", [uuid, this.user.getId(), layerClientId, projectClientId]).then((dbRes: SQLiteResult) => {
                    if (dbRes.rowsAffected != 1) return resolve({ success: true, data: { uuid: '' }, message: 'imageNotFound' })
                    return resolve({ success: true, data: { uuid: uuid }, message: '' })
                }, (error) => {
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                //TODO: Log service integration
                console.error('imageLocalDbService/getUuid error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Lokális image uuid lista lekérése réteg szerint
     * @param layerClientId
     * @param projectClientId
     */
    public async getLayersImgUuidList(layerClientId: string, projectClientId: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                this.sqlController.db.executeSql("SELECT uuid FROM images WHERE owner=? AND layerClientId=? AND projectClientId=?", [this.user.getId(), layerClientId, projectClientId]).then((dbRes: SQLiteResult) => {
                    let imgUuidList : Array<string> = []
                    for(let i = 0; i < dbRes.rows.length; i++) imgUuidList.push(dbRes.rows.item(i))
                    return resolve({ success: true, data: { imgUuidList: imgUuidList }, message: '' })
                }, (error) => {
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                //TODO: Log service integration
                console.error('imageLocalDbService/getLayersImgUuidList error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Image lekérése uuid alapján
     * @param layerClientId
     * @param projectClientId
     * @param uuid
     */
    public async getFeatureUuid(layerClientId: string, projectClientId: string, uuid: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                this.sqlController.db.executeSql("SELECT * FROM images WHERE uuid=? AND owner=? AND layerClientId=? AND projectClientId=?", [uuid, this.user.getId(), layerClientId, projectClientId]).then((dbRes: SQLiteResult) => {
                    if (dbRes.rows.length != 1) return resolve({ success: false, data: {}, message: 'imageNotFound' })
                    let feature = dbRes.rows.item(0)
                    return resolve({ success: true, data: { feature: feature }, message: '' })
                }, (error) => {
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                //TODO: Log service integration
                console.error('imageLocalDbService/getFeatureUuid error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Image syncAction lekérése
     * @param layerClientId
     * @param projectClientId
     * @param clientId
     */
    public async getSyncAction(layerClientId: string, projectClientId: string, clientId: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                this.sqlController.db.executeSql("SELECT * FROM images WHERE clientId=? AND owner=? AND layerClientId=? AND projectClientId=?", [clientId, this.user.getId(), layerClientId, projectClientId]).then((dbRes: SQLiteResult) => {
                    if (dbRes.rows.length != 1) return resolve({ success: false, data: {}, message: 'imageNotFound' })
                    let feature = dbRes.rows.item(0)
                    return resolve({ success: true, data: { feature: feature }, message: '' })
                }, (error) => {
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                //TODO: Log service integration
                console.error('imageLocalDbService/getSyncAction error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Image syncAction módosítás
     * @param clientId
     * @param layerClientId
     * @param projectClientId
     * @param syncAction
     */
    public async setSyncAction(clientId: string, layerClientId: string, projectClientId: string, syncAction: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                this.sqlController.db.executeSql("UPDATE images SET syncAction=? WHERE clientId=? AND owner=? AND layerClientId=? AND projectClientId=? AND uuid != ''", [syncAction, clientId, this.user.getId(), layerClientId, projectClientId]).then((dbRes: SQLiteResult) => {
                    if (dbRes.rowsAffected != 1) return resolve({ success: false, data: {}, message: 'imageNotFound' })
                    return resolve({ success: true, data: { syncAction: syncAction }, message: '' })
                }, (error) => {
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                //TODO: Log service integration
                console.error('imageLocalDbService/setSyncAction error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }
}
