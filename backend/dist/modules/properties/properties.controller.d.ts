import { PropertiesService } from './properties.service.js';
import { CreatePropertyDto, QueryPropertyDto, UploadPropertyImageDto } from './properties.dto.js';
export declare class PropertiesController {
    private readonly propertiesService;
    constructor(propertiesService: PropertiesService);
    private extractUserId;
    getSuggestions(query: string): Promise<{
        fullLabel: string;
        locality: string;
        city: string;
        pincode: string;
        lat: number;
        lng: number;
    }[]>;
    getMySaved(req: any): Promise<any[]>;
    getMyDrafts(req: any): Promise<any[]>;
    saveMyDraft(req: any, draft: any): Promise<{
        success: boolean;
        draft?: undefined;
    } | {
        success: boolean;
        draft: any;
    }>;
    deleteMyDraft(req: any, draftId: string): Promise<{
        success: boolean;
        draftId: string;
    }>;
    findAll(query: QueryPropertyDto, userId?: string, ownerOnly?: string): Promise<any>;
    getMyProperties(req: any, queryUserId?: string): Promise<{
        total: number;
        properties: import("../../common/mock-db.js").PropertyRecord[];
    }>;
    getMyPropertiesAlias(req: any, queryUserId?: string): Promise<{
        total: number;
        properties: import("../../common/mock-db.js").PropertyRecord[];
    }>;
    uploadImage(dto: UploadPropertyImageDto): Promise<{
        success: boolean;
        url: string;
        publicId: string;
        format: string | undefined;
        width: number | undefined;
        height: number | undefined;
        bytes: number | undefined;
        message: string;
    }>;
    boostMyProperties(req: any): Promise<{
        success: boolean;
        boostedCount: number;
    }>;
    deletePropertyImage(id: string, publicId?: string, bodyPublicId?: string): Promise<{
        success: boolean;
        message: string;
        property: any;
    }>;
    recordView(id: string, body: {
        viewerId?: string;
    }, req: any): Promise<{
        id: string;
        views: any;
    }>;
    findOne(id: string): Promise<any>;
    getOwnerDetails(id: string): Promise<{
        propertyId: any;
        title: any;
        ownerName: any;
        ownerPhone: any;
        verified: boolean;
        location: any;
    }>;
    toggleSave(id: string, req: any): Promise<{
        success: boolean;
        saved: boolean;
        propertyId: string;
    }>;
    create(dto: CreatePropertyDto, req: any): Promise<import("../../common/mock-db.js").PropertyRecord>;
    remove(id: string, req: any): Promise<{
        success: boolean;
        message: string;
    }>;
}
