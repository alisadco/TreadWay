package com.treadbay.backend.service;

import com.treadbay.backend.dto.InventoryItemDto;
import com.treadbay.backend.model.InventoryItem;
import com.treadbay.backend.repository.InventoryRepository;
import java.security.Principal;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class InventoryService {

    private final InventoryRepository inventory;
    private final ShopAccess access;

    public InventoryService(InventoryRepository inventory, ShopAccess access) {
        this.inventory = inventory;
        this.access = access;
    }

    @Transactional(readOnly = true)
    public List<InventoryItemDto> list(Long shopId, Principal principal) {
        access.requireMember(shopId, principal);
        return inventory.findByShopId(shopId, Sort.by(Sort.Order.asc("name").ignoreCase()))
            .stream().map(InventoryItemDto::from).toList();
    }

    // adds the item when it has no id, otherwise changes the existing one
    public void save(Long shopId, InventoryItemDto request, Principal principal) {
        access.requireMember(shopId, principal);
        if (request.id() == null) {
            InventoryItem item = new InventoryItem();
            item.setShopId(shopId);
            copyDetails(request, item);
            inventory.save(item);
        } else {
            inventory.findByIdAndShopId(request.id(), shopId).ifPresent(item -> copyDetails(request, item));
        }
    }

    public void delete(Long shopId, Long itemId, Principal principal) {
        access.requireMember(shopId, principal);
        inventory.deleteByIdAndShopId(itemId, shopId);
    }

    private void copyDetails(InventoryItemDto from, InventoryItem to) {
        to.setName(from.name().trim());
        to.setPrice(from.price());
        to.setCost(from.cost());
        to.setQuantity(from.quantity());
        to.setMinQty(from.minQty());
        to.setMaxQty(from.maxQty());
    }
}
