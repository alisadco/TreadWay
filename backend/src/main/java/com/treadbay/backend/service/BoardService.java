package com.treadbay.backend.service;

import com.treadbay.backend.dto.BoardDto;
import com.treadbay.backend.dto.BoardDto.ColumnDto;
import com.treadbay.backend.dto.BoardDto.PlacementDto;
import com.treadbay.backend.model.BoardColumn;
import com.treadbay.backend.model.BoardPlacement;
import com.treadbay.backend.repository.BoardColumnRepository;
import com.treadbay.backend.repository.BoardPlacementRepository;
import com.treadbay.backend.repository.TicketRepository;
import java.security.Principal;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class BoardService {

    private static final String INVOICE = "invoice";

    private final BoardColumnRepository columns;
    private final BoardPlacementRepository placements;
    private final TicketRepository tickets;
    private final ShopAccess access;

    public BoardService(BoardColumnRepository columns, BoardPlacementRepository placements, TicketRepository tickets,
            ShopAccess access) {
        this.columns = columns;
        this.placements = placements;
        this.tickets = tickets;
        this.access = access;
    }

    @Transactional(readOnly = true)
    public BoardDto load(Long shopId, Principal principal) {
        access.requireMember(shopId, principal);
        return new BoardDto(
            columns.findByKeyShopIdOrderByPosition(shopId).stream().map(ColumnDto::from).toList(),
            placements.findByKeyShopIdOrderByPosition(shopId).stream().map(PlacementDto::from).toList());
    }

    public void save(Long shopId, BoardDto board, Principal principal) {
        access.requireMember(shopId, principal);
        List<BoardPlacement> current = placements.findByKeyShopIdOrderByPosition(shopId);
        List<BoardColumn> removed = removedColumns(shopId, board);
        requireNoTickets(shopId, removed, current);
        requirePaidInvoices(shopId, board, current);
        columns.deleteAll(removed);
        placements.deleteAll(removedPlacements(board, current));
        saveColumns(shopId, board.columns());
        savePlacements(shopId, board.placements());
    }

    public boolean isInvoiced(Long shopId, Long ticketId) {
        return placements.existsByKeyShopIdAndKeyTicketIdAndColumnId(shopId, ticketId, INVOICE);
    }

    public void removeTicket(Long shopId, Long ticketId) {
        placements.deleteByKeyShopIdAndKeyTicketId(shopId, ticketId);
    }

    private List<BoardColumn> removedColumns(Long shopId, BoardDto board) {
        Set<String> kept = board.columns().stream().map(ColumnDto::id).collect(Collectors.toSet());
        return columns.findByKeyShopIdOrderByPosition(shopId).stream()
            .filter(column -> !kept.contains(column.getColumnId())).toList();
    }

    private List<BoardPlacement> removedPlacements(BoardDto board, List<BoardPlacement> current) {
        Set<Long> kept = board.placements().stream().map(PlacementDto::ticketId).collect(Collectors.toSet());
        return current.stream().filter(placement -> !kept.contains(placement.getTicketId())).toList();
    }

    // a column that still holds tickets can never be deleted
    private void requireNoTickets(Long shopId, List<BoardColumn> removed, List<BoardPlacement> current) {
        Set<String> removedIds = removed.stream().map(BoardColumn::getColumnId).collect(Collectors.toSet());
        List<Long> ticketIds = current.stream().filter(placement -> removedIds.contains(placement.getColumnId()))
            .map(BoardPlacement::getTicketId).toList();
        if (!ticketIds.isEmpty() && tickets.existsByShopIdAndIdIn(shopId, ticketIds)) throw Errors.conflict();
    }

    // only fully paid tickets can be moved into Invoice
    private void requirePaidInvoices(Long shopId, BoardDto board, List<BoardPlacement> current) {
        Set<Long> alreadyInvoiced = current.stream().filter(placement -> placement.getColumnId().equals(INVOICE))
            .map(BoardPlacement::getTicketId).collect(Collectors.toSet());
        for (PlacementDto placement : board.placements()) {
            if (!placement.columnId().equals(INVOICE) || alreadyInvoiced.contains(placement.ticketId())) continue;
            tickets.findByIdAndShopId(placement.ticketId(), shopId).ifPresent(ticket -> {
                if (!ticket.isFullyPaid()) throw Errors.conflict();
            });
        }
    }

    private void saveColumns(Long shopId, List<ColumnDto> newColumns) {
        int position = 0;
        for (ColumnDto column : newColumns) {
            columns.save(new BoardColumn(shopId, column.id(), column.name(), position++));
        }
    }

    private void savePlacements(Long shopId, List<PlacementDto> newPlacements) {
        int position = 0;
        for (PlacementDto placement : newPlacements) {
            placements.save(new BoardPlacement(shopId, placement.ticketId(), placement.columnId(), position++));
        }
    }
}
