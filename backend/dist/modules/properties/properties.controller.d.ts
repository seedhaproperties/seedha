import { PropertiesService } from './properties.service.js';
import { CreatePropertyDto, QueryPropertyDto, UploadPropertyImageDto } from './properties.dto.js';
export declare class PropertiesController {
    private readonly propertiesService;
    constructor(propertiesService: PropertiesService);
    getSuggestions(query: string): Promise<{
        fullLabel: string;
        locality: string;
        city: string;
        pincode: string;
        lat: number;
        lng: number;
    }[]>;
    getMySaved(req: any): Promise<{
        id: string;
        title: string;
        description: string;
        listingType: import("@prisma/client").$Enums.ListingType;
        propertyType: string;
        status: import("@prisma/client").$Enums.PropertyStatus;
        price: number;
        priceLabel: string;
        location: string;
        city: string;
        area: number;
        bedrooms: number;
        bathrooms: number;
        furnishing: string;
        parking: boolean;
        deposit: number | null;
        maintenance: number | null;
        facing: string | null;
        floor: string | null;
        totalFloors: number | null;
        images: string[];
        amenities: string[];
        verified: boolean;
        featured: boolean;
        latitude: number | null;
        longitude: number | null;
        pincode: string | null;
        ownerId: string | null;
        ownerName: string;
        ownerPhone: string;
        rejectionReason: string | null;
        fieldAgentName: string | null;
        fieldNotes: string | null;
        verifiedAt: Date | null;
        publishedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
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
        error?: undefined;
    } | {
        success: boolean;
        error: any;
        saved?: undefined;
        propertyId?: undefined;
    }>;
    create(dto: CreatePropertyDto, req: any): Promise<import("../../common/mock-db.js").PropertyRecord>;
    remove(id: string, req: any): Promise<{
        success: boolean;
        message: string;
    }>;
}
